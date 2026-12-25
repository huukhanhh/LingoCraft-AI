"""Tạo apps/api/data/places.json: địa điểm quanh các điểm du lịch Việt Nam (FR-35, DEC-19).

Nguồn: Overture Maps, theme places (https://docs.overturemaps.org/guides/places/), giấy phép
CDLA-Permissive-2.0, Apache-2.0, CC0-1.0. Chạy lại khi cần dữ liệu mới:

    pip install pyarrow
    python3 scripts/build-places.py 2026-12-16.0

Tên bản phát hành ở https://docs.overturemaps.org/release-calendar/.
"""

import collections
import concurrent.futures
import json
import math
import os
import pathlib
import re
import sys
import unicodedata

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as fs
import pyarrow.parquet as pq

# Tên, vĩ độ, kinh độ, bán kính (km), các cách viết khác của điểm đến
AREAS = [
    ("Hà Nội", 21.030, 105.850, 9, []),
    ("TP. Hồ Chí Minh", 10.777, 106.700, 9, ["Hồ Chí Minh", "Sài Gòn", "HCM", "TPHCM", "Saigon"]),
    ("Đà Nẵng", 16.060, 108.225, 13, ["Danang"]),
    ("Bà Nà", 15.997, 107.992, 4, []),
    ("Hội An", 15.880, 108.335, 8, []),
    ("Mỹ Sơn", 15.775, 108.115, 7, []),
    ("Huế", 16.463, 107.590, 14, ["Hue"]),
    ("Lăng Cô", 16.245, 108.075, 9, []),
    ("Đà Lạt", 11.940, 108.440, 13, ["Dalat"]),
    ("Nha Trang", 12.240, 109.190, 11, []),
    ("Cam Ranh", 11.920, 109.155, 14, []),
    ("Phú Quốc", 10.215, 103.980, 26, []),
    ("Phan Thiết", 10.940, 108.180, 24, ["Mũi Né", "Mui Ne"]),
    ("Vũng Tàu", 10.350, 107.085, 8, []),
    ("Hồ Tràm", 10.480, 107.390, 14, ["Hồ Cốc", "Xuyên Mộc"]),
    ("Côn Đảo", 8.690, 106.610, 10, []),
    ("Hạ Long", 20.955, 107.060, 14, ["Quảng Ninh"]),
    ("Cát Bà", 20.727, 107.048, 8, []),
    ("Cô Tô", 20.975, 107.765, 8, []),
    ("Móng Cái", 21.525, 107.965, 14, ["Trà Cổ"]),
    ("Hải Phòng", 20.855, 106.683, 9, []),
    ("Đồ Sơn", 20.710, 106.785, 6, []),
    ("Ninh Bình", 20.250, 105.940, 14, ["Tràng An", "Tam Cốc"]),
    ("Sa Pa", 22.335, 103.843, 9, ["Sapa", "Lào Cai"]),
    ("Hà Giang", 22.825, 104.985, 9, []),
    ("Đồng Văn", 23.250, 105.330, 20, ["Mèo Vạc", "Lũng Cú"]),
    ("Mộc Châu", 20.845, 104.650, 14, []),
    ("Sơn La", 21.327, 103.914, 9, []),
    ("Điện Biên Phủ", 21.386, 103.017, 9, ["Điện Biên"]),
    ("Mai Châu", 20.660, 105.080, 9, []),
    ("Tam Đảo", 21.455, 105.645, 6, []),
    ("Ba Vì", 21.075, 105.370, 12, []),
    ("Cao Bằng", 22.665, 106.258, 9, []),
    ("Bản Giốc", 22.850, 106.710, 9, ["Trùng Khánh"]),
    ("Ba Bể", 22.405, 105.620, 9, ["Bắc Kạn"]),
    ("Lạng Sơn", 21.853, 106.761, 9, []),
    ("Mù Cang Chải", 21.850, 104.085, 12, []),
    ("Nghĩa Lộ", 21.605, 104.505, 9, ["Yên Bái"]),
    ("Thái Nguyên", 21.590, 105.840, 9, []),
    ("Việt Trì", 21.330, 105.390, 12, ["Phú Thọ", "Đền Hùng"]),
    ("Bắc Ninh", 21.185, 106.070, 9, []),
    ("Thanh Hóa", 19.807, 105.776, 8, ["Thanh Hoá"]),
    ("Sầm Sơn", 19.745, 105.900, 6, []),
    ("Pù Luông", 20.455, 105.225, 12, []),
    ("Vinh", 18.675, 105.690, 9, ["Nghệ An"]),
    ("Cửa Lò", 18.805, 105.715, 6, []),
    ("Hà Tĩnh", 18.343, 105.905, 9, []),
    ("Đồng Hới", 17.470, 106.610, 9, ["Quảng Bình"]),
    ("Phong Nha", 17.590, 106.290, 11, ["Kẻ Bàng"]),
    ("Đông Hà", 16.815, 107.100, 12, ["Quảng Trị"]),
    ("Tam Kỳ", 15.570, 108.480, 9, ["Quảng Nam"]),
    ("Quảng Ngãi", 15.120, 108.800, 9, []),
    ("Lý Sơn", 15.380, 109.115, 6, []),
    ("Quy Nhơn", 13.775, 109.225, 13, ["Bình Định", "Quy Nhon"]),
    ("Tuy Hòa", 13.095, 109.310, 12, ["Phú Yên", "Tuy Hoà"]),
    ("Phan Rang", 11.570, 108.990, 14, ["Ninh Thuận", "Vĩnh Hy", "Ninh Chữ"]),
    ("Buôn Ma Thuột", 12.670, 108.040, 12, ["Đắk Lắk", "Đăk Lăk", "Dak Lak", "Ban Mê Thuột"]),
    ("Pleiku", 13.980, 108.005, 12, ["Gia Lai"]),
    ("Kon Tum", 14.350, 108.005, 9, []),
    ("Măng Đen", 14.605, 108.285, 9, []),
    ("Gia Nghĩa", 12.000, 107.690, 14, ["Đắk Nông", "Đăk Nông", "Tà Đùng"]),
    ("Bảo Lộc", 11.548, 107.807, 12, []),
    ("Tây Ninh", 11.320, 106.130, 14, ["Núi Bà Đen"]),
    ("Biên Hòa", 10.950, 106.820, 9, ["Đồng Nai", "Biên Hoà"]),
    ("Thủ Dầu Một", 10.980, 106.660, 9, ["Bình Dương"]),
    ("Cần Thơ", 10.030, 105.780, 9, []),
    ("Mỹ Tho", 10.355, 106.360, 9, ["Tiền Giang"]),
    ("Bến Tre", 10.240, 106.375, 9, []),
    ("Vĩnh Long", 10.250, 105.970, 9, []),
    ("Sa Đéc", 10.295, 105.760, 8, ["Đồng Tháp"]),
    ("Cao Lãnh", 10.460, 105.635, 9, []),
    ("Châu Đốc", 10.690, 105.095, 10, ["Trà Sư", "Núi Sam"]),
    ("Long Xuyên", 10.375, 105.435, 9, ["An Giang"]),
    ("Hà Tiên", 10.385, 104.490, 10, []),
    ("Rạch Giá", 10.010, 105.085, 9, ["Kiên Giang"]),
    ("Sóc Trăng", 9.603, 105.975, 9, []),
    ("Bạc Liêu", 9.285, 105.725, 12, []),
    ("Cà Mau", 9.177, 105.150, 9, []),
    ("Trà Vinh", 9.935, 106.345, 9, []),
]
LIMIT = {"sight": 40, "food": 60, "cafe": 40, "stay": 50}
BASIC = {
    "restaurant": "food",
    "casual_eatery": "food",
    "cafe": "cafe",
    "coffee_shop": "cafe",
    "hotel": "stay",
    "resort": "stay",
}
SIGHT_TOPS = {
    "cultural_and_historic",
    "geographic_entities",
    "arts_and_entertainment",
    "sports_and_recreation",
}
SIGHT_BASIC = {
    "public_plaza", "train_station", "shopping", "food_and_beverage_store", "shopping_mall",
    "convenience_store", "travel_service", "farmers_market", "market",
}  # fmt: skip
# Overture gắn nhãn "di tích" cho cả căn hộ, cửa hàng, nên chỉ nhận tên mở đầu như nơi tham quan.
SIGHT = re.compile(
    r"^(chùa|thiền viện|nhà thờ|bảo tàng|lăng|đại nội|điện|đền|đình|miếu|cung|tháp|thành cổ|kinh thành"
    r"|hoàng thành|cầu|bãi biển|bãi tắm|biển|bãi|đảo|bán đảo|hồ|thác|suối|đồi|núi|đèo|hang|động|vịnh|đầm"
    r"|rừng|vườn quốc gia|vườn thú|vườn hoa|công viên|quảng trường|khu du lịch|kdl|khu di tích|di tích"
    r"|danh thắng|thánh địa|thung lũng|phố cổ|phố đi bộ|chợ|dinh|nhà tù|địa đạo|cột cờ|văn miếu"
    r"|tòa thánh|toà thánh|mũi|hải đăng|cao nguyên|làng|nhà hát|bưu điện|cù lao|cồn|sân chim|ga|gành|ghềnh|hòn|bến|chợ nổi|tràng an|tam cốc|eo gió|kỳ co"
    r"|bà nà hills|ngũ hành sơn|fansipan|vinwonders|vinpearl safari|sun world)( \S|$)",
    re.IGNORECASE,
)
# Dịch vụ, chỗ ở, cửa hàng mượn tên nơi nổi tiếng
NOT_SIGHT = re.compile(
    r"\b(can ho|apartment|homestay|hotel|khach san|villa|house|spa|shop|cua hang|cong ty|tnhh|ban|mua"
    r"|cho thue|thue|taxi|xe|tour|dich vu|quan|nha hang|cafe|coffee|ca phe|karaoke|massage|studio|dat nen"
    r"|chung cu|gym|yoga|billiards?|bida|bong da|the thao|doan|gdpt|gia dinh phat tu|ca doan|hoi|truong"
    r"|trung tam|van phong|chi nhanh|ho boi|be boi|ho cau|cau long|cau ca|cho meo|thu y|ho so|resort"
    r"|cay canh|ca canh|ca koi|hai san|do an|ktv|travel|du lich viet|vinh hang|nghia trang|dieu hoa|ho tung mau|dien hoa|cho hoa|cung cap|nang luong|complex|vat lieu|noi that|dien (may|lanh|thoai|tu|nuoc|luc)"
    r"|cho tot|lang nuong|ho tieu|bien (bac|quang cao|so)|dong ho|dong phuc|dinh cu|dinh duong)\b"
)
# Nơi bán hàng, dịch vụ bị gắn nhầm nhãn quán ăn, cà phê, khách sạn
NOT_VENUE = re.compile(
    r"\b(bao hiem|bat dong san|bds|cong ty|tnhh|cty|dntn|ton nhua|xa go|vat lieu|noi that|phu kien|media|livestream"
    r"|truyen thong|su kien|quang cao|in an|wedding|tiec cuoi|studio|spa|gym|karaoke|ktv|massage|shop|sua chua"
    r"|dien (may|lanh|thoai)|may tinh|laptop|nguyen lieu|dung cu|may pha|thiet bi|nhuong quyen|setup|giao hang"
    r"|dai ly|phan phoi|tap hoa|van phong|cho thue|thue xe|taxi|tour|travel|ve may bay|truong|trung tam|kidzone"
    r"|phong kham|nha thuoc|my pham|thoi trang|hoc vien|tuyen dung|gia si|combo|chung cu|dat nen|hoi nhom)\b"
)
GENERIC = {
    "cong vien", "pho di bo", "hai dang", "cao nguyen", "dien bien phu", "ho chi minh", "hang de", "lang xua",
    "bai tam", "bai bien", "bai da", "ho van", "cho chieu", "nha tho ho", "nha tho lon", "cho moi",
}  # fmt: skip
JUNK = re.compile(r"\d{7,}|0\d{2,3}[ .]\d{3}|http|www|\||[@#*!~<>]|\b(sỉ|tuyển|sale|ship|sang nhượng)\b", re.I)


def plain(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if not unicodedata.combining(c)).replace("đ", "d")
    return " ".join(re.findall(r"[^\W_]+", text))


def tidy(name: str) -> str:
    """"BÃI KHEM", "PhỐ CỔ HÀ NỘI" thành "Bãi Khem", "Phố Cổ Hà Nội"."""
    name = name.strip(" .-_")
    odd = any(c.isupper() for word in name.split() for c in word[1:] if not word.isascii())
    if odd:
        name = " ".join(w[:1].upper() + w[1:].lower() for w in name.split())
    return name[:1].upper() + name[1:]


def download(release: str) -> list[dict]:
    proxy = os.environ.get("HTTPS_PROXY")
    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=proxy)
    root = f"overturemaps-us-west-2/release/{release}/theme=places/type=place"
    west, east, south, north = 102.0, 109.7, 8.3, 23.5

    def groups(file):
        meta = pq.ParquetFile(s3.open_input_file(file.path)).metadata
        columns = {meta.row_group(0).column(i).path_in_schema: i for i in range(meta.num_columns)}
        for g in range(meta.num_row_groups):
            x, y = (meta.row_group(g).column(columns[c]).statistics for c in ("bbox.xmin", "bbox.ymin"))
            if x.max >= west and x.min <= east and y.max >= south and y.min <= north:
                yield file.path, g

    def read(group):
        columns = ["id", "confidence", "websites", "addresses", "names", "sources"]
        columns += ["operating_status", "basic_category", "taxonomy", "brand", "bbox"]
        table = pq.ParquetFile(s3.open_input_file(group[0])).read_row_group(group[1], columns=columns)
        x, y = pc.struct_field(table["bbox"], "xmin"), pc.struct_field(table["bbox"], "ymin")
        inside = pc.and_(
            pc.and_(pc.greater(x, west), pc.less(x, east)),
            pc.and_(pc.greater(y, south), pc.less(y, north)),
        )
        return table.filter(inside)

    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        files = s3.get_file_info(fs.FileSelector(root))
        found = [g for part in pool.map(lambda f: list(groups(f)), files) for g in part]
        rows = pa.concat_tables(list(pool.map(read, found))).to_pylist()
    return [r for r in rows if r["addresses"] and r["addresses"][0]["country"] in ("VN", None)]


def kind_of(row: dict, name: str) -> str | None:
    basic = row["basic_category"]
    if basic in BASIC:
        if NOT_VENUE.search(plain(name)):
            return None
        return BASIC[basic]
    top = ((row["taxonomy"] or {}).get("hierarchy") or [""])[0]
    if top not in SIGHT_TOPS and basic not in SIGHT_BASIC:
        return None
    key = plain(name)
    museum = basic == "museum" and re.search(r"museum|bảo tàng", name, re.I)
    if not (museum or SIGHT.match(name)) or NOT_SIGHT.search(key):
        return None
    return "sight"


def main(release: str) -> None:
    rows = download(release)
    cells = collections.defaultdict(list)
    for r in rows:
        r["name"] = re.sub(r"\s+", " ", unicodedata.normalize("NFC", r["names"]["primary"] or "")).strip()
        r["key"] = plain(r["name"])
        r["lat"], r["lng"] = r["bbox"]["ymin"], r["bbox"]["xmin"]
        cells[int(r["lat"] * 2), int(r["lng"] * 2)].append(r)

    result = []
    for area, lat, lng, km, aliases in AREAS:
        near = [
            r
            for i in range(-1, 2)
            for j in range(-1, 2)
            for r in cells[int(lat * 2) + i, int(lng * 2) + j]
            if math.hypot((r["lat"] - lat) * 111, (r["lng"] - lng) * 111 * math.cos(math.radians(lat))) <= km
        ]
        # Nơi nổi tiếng thì nhiều quán, khách sạn, dịch vụ quanh đó nhắc tên nó.
        mentions = collections.Counter()
        for r in near:
            words = r["key"].split()
            mentions.update({" ".join(words[i : i + n]) for n in range(2, 6) for i in range(len(words) - n + 1)})
        kinds = {}
        for kind, limit in LIMIT.items():
            picked = []
            for r in near:
                name = re.split(r"\s+[-–|]\s+|,|\(", r["name"])[0].strip() if kind == "sight" else r["name"]
                name = tidy(name)
                if not 4 <= len(name) <= (45 if kind == "sight" else 60) or JUNK.search(name):
                    continue
                if r["operating_status"] not in (None, "open") or kind_of(r, name) != kind:
                    continue
                key = plain(name)
                if len(key.split()) < 2 or key in GENERIC:
                    continue
                score = r["confidence"] + 0.1 * bool(r["websites"])
                if kind == "sight":
                    known = mentions[" ".join(key.split()[:5])]
                    if r["confidence"] < 0.6 or known < 2:
                        continue
                    score = math.log2(known) + r["confidence"]
                elif r["confidence"] < 0.85:
                    continue
                elif r["brand"] and kind != "stay":
                    score -= 1  # quán chuỗi có ở mọi nơi
                picked.append((score, name, key, r))
            picked.sort(key=lambda p: (-p[0], p[1], p[3]["id"]))
            seen, chosen = set(), []
            for _, name, key, r in picked:
                same = " ".join(w for w in key.split() if w not in plain(area).split()) or key
                close = any(
                    abs(r["lat"] - o["lat"]) < 0.004
                    and abs(r["lng"] - o["lng"]) < 0.004
                    and (o["same"] in same or same in o["same"])
                    for o in chosen
                )
                if same in seen or close:
                    continue
                seen.add(same)
                street = (r["addresses"][0]["freeform"] or "").strip()
                chosen.append(
                    {
                        "same": same,
                        "lat": r["lat"],
                        "lng": r["lng"],
                        "row": [
                            r["id"],
                            name,
                            "" if len(street) > 80 or JUNK.search(street) or plain(street) == key else street,
                            round(r["lat"], 5),
                            round(r["lng"], 5),
                        ],
                    }
                )
                if len(chosen) == limit:
                    break
            kinds[kind] = [c["row"] for c in chosen]
        print(area, {k: len(v) for k, v in kinds.items()})
        result.append({"id": plain(area).replace(" ", "-"), "name": area, "aliases": aliases, "kinds": kinds})

    out = pathlib.Path(__file__).parent.parent / "apps/api/data/places.json"
    out.parent.mkdir(exist_ok=True)
    lines = ",\n".join(json.dumps(a, ensure_ascii=False, separators=(",", ":")) for a in result)
    out.write_text(f'{{"release":"{release}","areas":[\n{lines}\n]}}\n', encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
