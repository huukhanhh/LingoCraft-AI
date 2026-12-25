# 🧠 Product Knowledge Vault (AI-Native Second Brain) - TrekMate

> Kho lưu trữ tri thức tập trung (Single Source of Truth - SSOT) cho dự án **TrekMate — Ứng dụng Web Lên Kế Hoạch Du Lịch Thông Minh**. Toàn bộ tài liệu được chuẩn hóa bằng Markdown & Mermaid, liên kết chéo ngữ cảnh chặt chẽ nhằm cung cấp bối cảnh chuẩn xác cho AI Agent (chống Hallucination, kiểm soát Scope Creep).

## Hồ sơ thực hành

- [Bảng kiểm 36 đầu ra](./07-showcase/sdlc-index.md) · [Phiếu thu thập dữ liệu nhóm](./07-showcase/phieu-nhom.xlsx)
- Tuần 1 · [Cơ hội](./01-discovery/opportunity-backlog.md) · [Kiểm chứng vấn đề](./01-discovery/problem-validation.md)
- Tuần 5 · [Báo cáo, lỗi và nghiệm thu](./06-release/README.md) · [Hướng dẫn sử dụng](./06-release/user-guide.md)
- Tuần 6 · [Hồ sơ trình bày](./07-showcase/README.md) · [Slide](./07-showcase/TrekMate.pptx) · [Video chạy thử](./07-showcase/demo.mp4)

Phạm vi và kiến trúc dưới đây là mục tiêu của dự án. Xem [đối chiếu với bản thử c0e7be7](./07-showcase/value-evaluation.md) để biết giới hạn thực tế về tuyến đường và các mục chưa đo.

---

## 🗺️ Sơ đồ liên kết tri thức (Knowledge Graph)

```mermaid
graph TD
    A[01. Market & Needs] --> B[02. Problem Statement]
    B --> C[03. Product Vision & OKRs]
    B --> D[Personas & Pain Points]
    C --> E[04. Product Canvas & Lean Canvas]
    D --> E
    D --> F[02. Design System & Prototype]
    E --> G[03. PRDs & User Stories]
    F --> G
    G --> H[04. Architecture & DB Schema]
```

---

## 📌 Tổng quan Đề tài & Thông tin Dự án

* **Tên đề tài:** Xây dựng ứng dụng Web lên kế hoạch du lịch thông minh (TrekMate)
* **Học phần:** Quản trị Dự án Phần mềm
* **Đơn vị đào tạo:** Trường Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn (VKU) — Đại học Đà Nẵng
* **Nhóm thực hiện:** Nhóm F5

---

## 🎯 3 Trụ Cột Phạm Vi Cốt Lõi (Core System Scope)

| Scope | Tên phân hệ | Mô tả nghiệp vụ cốt lõi |
| :--- | :--- | :--- |
| **SCOPE 1** | **Quản Lý Tài Khoản & Phân Quyền** | Đăng ký, đăng nhập xác thực mã OTP qua Email, cập nhật hồ sơ sở thích & gu du lịch cá nhân, phân quyền Người dùng (Traveler) & Quản trị viên (Admin), cơ chế khóa tài khoản bảo mật (Revoke Token). |
| **SCOPE 2** | **Quản Lý Lịch Trình & Công Việc** | Lập kế hoạch du lịch tự động bằng Google Gemini API (dòng Flash, tên model chốt trong AI contract) (< 30s), tối ưu tuyến đường di chuyển ngắn nhất trên bản đồ OpenStreetMap tương tác, phân công Checklist công việc nhóm theo thời gian thực (Realtime ToDo $\rightarrow$ InProgress $\rightarrow$ Done). |
| **SCOPE 3** | **Quản Lý Ngân Sách & Chi Phí** | Thiết lập hạn mức chi tiêu tự động theo tỷ lệ vàng (Di chuyển 30%, Lưu trú 30%, Ăn uống 25%, Dự phòng 15%), bóc tách khoản chi thực tế kèm cảnh báo đỏ khi chạm > 90%, tự động tính toán chênh lệch và quyết toán chia tiền qua VietQR. |

---

## 🏗️ Kiến Trúc Công Nghệ Áp Dụng

* **Frontend:** React + Vite + TypeScript + Tailwind CSS (Single Page Application - SPA hiện đại, tối ưu trải nghiệm Responsive trên Desktop & Mobile Web).
* **Backend:** Node.js + Express.js (RESTful API điều phối nghiệp vụ, xác thực bảo mật và trung gian truyền thông AI Gateway).
* **AI Engine & Bản đồ:** Google Gemini API (dòng Flash, tên model chốt trong AI contract) và OpenStreetMap: Leaflet hiện bản đồ, Nominatim tìm vị trí địa điểm (DEC-15).
* **Cơ sở dữ liệu & Xác thực:** Firebase Ecosystem (Cloud Firestore Realtime NoSQL & Firebase Authentication).
* **Hạ tầng triển khai:** Vercel Hosting & Cloudflare DNS.

---

## 📂 Cấu trúc Kho Tri thức (Vault Structure)

```text
├── README.md                                 # Bản đồ tri thức & Tổng quan dự án (File này)
├── AGENTS.md                                 # Điểm vào chung cho mọi AI Agent (Cursor, Codex…)
├── CLAUDE.md                                 # Điểm vào cho Claude Code, trỏ về AGENTS.md
├── CONTRIBUTING.md                           # Tóm tắt cách đóng góp cho người mới
├── package.json                              # npm workspaces: apps/*, packages/*
├── firestore.rules · firebase.json           # Security Rules (chỉ đọc) và cấu hình Emulator
├── scripts/check-bundle-secrets.mjs          # Kiểm bundle FE không chứa secret server
├── .github/
│   ├── copilot-instructions.md               # Chỉ thị ngữ cảnh cho GitHub Copilot
│   ├── pull_request_template.md              # Mẫu PR: AC ↔ TC, phần AI sinh, tự review
│   └── workflows/ci.yml                      # CI: lint, format, typecheck, test, build, kiểm secret
├── apps/
│   ├── web/                                  # SPA React + Vite + TypeScript + Tailwind CSS
│   └── api/                                  # Express 5 + TypeScript (Vercel Function)
├── packages/
│   └── shared/                               # Kiểu, Zod schema, mã lỗi dùng chung
├── .agents/skills/                           # Skill design bên thứ ba (frontend-design, ui-ux-pro-max)
├── 00-ai-harness/                            # Bộ công cụ điều phối, kiểm soát & ghìm cương AI
│   ├── po-kit.md                             # Quy tắc PO, guardrails & biểu mẫu chuẩn
│   ├── prompts-and-reviews.md                # Nhật ký Human-in-the-loop & review thực tế
│   ├── skill.md                              # PO Discovery Skill (Single Source of Truth)
│   ├── ui-ux-skill.md                        # UI/UX Web Design & Component Skill
│   ├── ui-ux-prototype.md                    # Module prototype bấm thử (GĐ2, T2)
│   ├── requirements-skill.md                 # Requirements Skill GĐ3 (PRD + User Stories)
│   ├── requirements-contract.md              # Quy tắc chung GĐ3: thẻ nguồn, ID, truy vết, AC
│   ├── requirements-prd.md                   # Module PRD
│   ├── requirements-user-stories.md          # Module User Stories + Backlog
│   ├── decision-log.md                       # Nhật ký quyết định của PO và nhóm
│   ├── architecture-skill.md                 # Architecture Skill (cuối T2): kiến trúc, DB, API, AI contract
│   ├── architecture-solution.md              # Module kiến trúc giải pháp
│   ├── architecture-data-model.md            # Module database Firestore
│   ├── architecture-api.md                   # Module API Express
│   ├── architecture-ai-contract.md           # Module hợp đồng AI Gemini
│   ├── build-skill.md                        # Vibe Code Skill GĐ4 (T3–T4): một story một PR
│   ├── build-setup.md                        # Module môi trường, repo, CI, deploy
│   ├── build-conventions.md                  # Module quy ước code (duy nhất của repo)
│   ├── build-story.md                        # Module quy trình làm một User Story
│   ├── build-test.md                         # Module test case, test data, kết quả test
│   ├── build-review.md                       # Module checklist tự review và review PR
│   ├── build-docs.md                         # Module cập nhật tài liệu kỹ thuật
│   ├── release-skill.md                      # Release Skill GĐ5a (T5): QA, UAT, deploy, hướng dẫn
│   ├── release-qa.md · release-uat.md        # Module test report + Defect Log · UAT
│   ├── release-deploy.md · release-guide.md  # Module deploy + Release Notes · hướng dẫn sử dụng
│   ├── showcase-skill.md                     # Showcase Skill GĐ5b (T6): SDLC, giá trị, AI Kit, thuyết trình, retro
│   ├── showcase-sdlc.md · showcase-value.md  # Module hồ sơ SDLC + sản phẩm · đánh giá giá trị
│   ├── showcase-kit.md · showcase-pitch.md   # Module AI Skills Kit · thuyết trình
│   ├── showcase-retro.md                     # Module Team Retrospective
│   └── glossary.md                           # Thuật ngữ và từ viết tắt
├── 01-discovery/                             # Giai đoạn Nghiên cứu & Định nghĩa Sản phẩm
│   ├── 01-market-and-needs.md                # Nhu cầu người dùng, phân tích đối thủ & Market Gap
│   ├── 02-problem-statement.md               # Tuyên bố vấn đề chuẩn hóa & sơ đồ nguyên nhân - hệ quả
│   ├── 03-product-vision.md                  # Tầm nhìn Geoffrey Moore, 3 Goals & SMART OKRs
│   ├── 04-product-canvas.md                  # Product Canvas, Lean Canvas 9 ô & User Journey
│   ├── 05-mvp-moscow.md                      # Phân loại phạm vi MVP theo ma trận MoSCoW
│   ├── 06-value-proposition.md               # Value Proposition Canvas 2 persona + bảng Fit với MVP
│   ├── 07-user-journey-map.md                # Hành trình As-is / To-be, Moment of truth
│   └── personas/                             # Chân dung người dùng từ dữ liệu thực tế
│       ├── persona-01-student.md             # Bạn An - Sinh viên VKU (Trưởng nhóm du lịch tiết kiệm)
│       └── persona-02-working-pro.md         # Anh Tuấn - Nhân viên văn phòng (Du lịch ngắn ngày)
├── 02-design-system/                         # Hệ thống thiết kế giao diện (V2 DRAFT)
│   ├── design-tokens-v2.md                   # Màu, chữ, khoảng cách, Light/Dark
│   ├── component-library-v2.md               # Component tái sử dụng + quy trình Vibe Coding tạm thời
│   ├── prototype-screens.md                  # Đặc tả 32 màn hình (Screen ID)
│   └── prototype/                            # Prototype HTML bấm thử luồng MVP (index.html + README)
├── 03-requirements/                          # Đặc tả yêu cầu & User Stories (V1 DRAFT, chờ PO review)
│   ├── README.md                             # Mục lục, đầu vào đã dùng, bảng độ phủ
│   ├── prd.md                                # PRD: FR, BR, NFR, vai trò, thực thể nghiệp vụ
│   ├── open-decisions.md                     # Câu hỏi mở, giả định, lỗi báo lại GĐ trước
│   ├── product-backlog.md                    # Backlog 2 sprint + T5 nếu kịp (DEC-03), ma trận truy vết
│   └── user-stories/
│       ├── us-01-auth-and-profile.md
│       ├── us-02-ai-itinerary-generator.md
│       ├── us-03-interactive-map-routing.md
│       ├── us-04-group-task-checklist.md
│       └── us-05-budget-expense-vietqr.md
├── 04-architecture/                          # Kiến trúc giải pháp & thiết kế CSDL (V1 DRAFT)
│   ├── README.md                             # Mục lục, câu hỏi cho Tech Lead / PO
│   ├── software-architecture.md              # C4, luồng chính, bảo mật, NFR, deploy, cấu trúc repo, ADR
│   ├── db-schema.md                          # Collection Firestore, kiểu, index, ma trận quyền
│   ├── api-spec.md                           # Endpoint Express, middleware, mã lỗi
│   └── ai-contract.md                        # Prompt, JSON Schema, xác minh địa điểm, test
├── 05-development/                           # Vibe Code T3–T4 (IN PROGRESS)
│   ├── README.md                             # Trạng thái story Sprint 1–2, velocity
│   ├── dev-setup.md                          # Cài đặt, lệnh, biến môi trường, deploy
│   └── test-cases.md                         # Test case theo AC, test data, kết quả
├── 06-release/                               # Verify & Release T5 (đã kiểm thử trên Cloud, chờ UAT)
│   └── README.md                             # 6 đầu ra T5 ↔ file ↔ module, URL bản phát hành
└── 07-showcase/                              # Validate & Showcase T6 (đã có hồ sơ và slide dự thảo)
    └── README.md                             # 6 đầu ra T6 ↔ file ↔ module
```
