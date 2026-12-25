import { Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import {
  COMMENT_LIMIT,
  type CommentInput,
  type Member,
  type Trip,
  type TripComment,
} from '@trekmate/shared';
import { AppError } from '../lib/app-error.js';
import { requireData } from './trips.js';

interface StoredComment {
  id: string;
  authorId: string;
  text: string;
  createdAt: Timestamp;
}

/** Bình luận trong chuyến (F-S2-07, DEC-21). Đọc/ghi qua API; tên người viết lấy từ phiên đăng nhập. */
export function commentService(trip: DocumentReference, uid: string) {
  const db = trip.firestore;
  const comments = trip.collection('comments');
  const members = trip.collection('members');

  return {
    async list(): Promise<TripComment[]> {
      const [commentSnap, memberSnap] = await Promise.all([
        comments.orderBy('createdAt', 'desc').limit(COMMENT_LIMIT).get(),
        members.get(),
      ]);
      const byUid = new Map(memberSnap.docs.map((doc) => [doc.id, doc.data() as Member]));
      return commentSnap.docs.map((doc) => {
        const row = doc.data() as StoredComment;
        const author = byUid.get(row.authorId);
        return {
          id: doc.id,
          authorId: row.authorId,
          authorName: author?.displayName || 'Thành viên',
          ...(author?.avatarUrl ? { authorAvatarUrl: author.avatarUrl } : {}),
          text: row.text,
          createdAt: row.createdAt.toDate().toISOString(),
        };
      });
    },

    async create(input: CommentInput): Promise<TripComment> {
      const [memberDoc, userDoc] = await Promise.all([
        members.doc(uid).get(),
        db.collection('users').doc(uid).get(),
      ]);
      const member = memberDoc.data() as Member | undefined;
      const authorName =
        member?.displayName ||
        (typeof userDoc.get('displayName') === 'string' ? userDoc.get('displayName') : null) ||
        'Thành viên';
      const authorAvatarUrl =
        member?.avatarUrl ??
        (typeof userDoc.get('avatarUrl') === 'string' ? userDoc.get('avatarUrl') : undefined);

      const ref = comments.doc();
      const now = Timestamp.now();
      await db.runTransaction(async (tx) => {
        const data = requireData<Trip>(await tx.get(trip));
        if (!data.memberIds.includes(uid))
          throw new AppError('not-trip-member', 'Bạn không có quyền xem chuyến đi này.');
        tx.create(ref, {
          id: ref.id,
          authorId: uid,
          text: input.text,
          createdAt: now,
        } satisfies StoredComment);
      });

      return {
        id: ref.id,
        authorId: uid,
        authorName,
        ...(authorAvatarUrl ? { authorAvatarUrl } : {}),
        text: input.text,
        createdAt: now.toDate().toISOString(),
      };
    },

    async remove(commentId: string): Promise<void> {
      const ref = comments.doc(commentId);
      await db.runTransaction(async (tx) => {
        const data = requireData<Trip>(await tx.get(trip));
        const existing = requireData<StoredComment>(await tx.get(ref));
        if (uid !== existing.authorId && uid !== data.organizerId) {
          throw new AppError('forbidden', 'Bạn không có quyền xoá bình luận này.');
        }
        tx.delete(ref);
      });
    },
  };
}
