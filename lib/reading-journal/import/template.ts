import * as XLSX from "xlsx";

/** 模板下载：xlsx 模板（Books + Notes 双 Sheet）与 JSON 示例文件 */

/** Books / Notes 工作表列（导入模板与数据导出共用，保证往返一致） */
export const BOOK_COLUMNS = [
  "id", "title", "author", "publisher", "coverUrl", "description", "doubanUrl",
  "rating", "status", "startDate", "finishDate", "reviewContent",
];
export const NOTE_COLUMNS = ["id", "bookId", "quoteContent", "pageNumber", "thoughtContent", "createdAt"];

const TEMPLATE_BOOKS = [
  {
    id: "book-001",
    title: "示例书名",
    author: "示例作者",
    publisher: "示例出版社",
    coverUrl: "https://example.com/cover.jpg",
    description: "书籍简介，可留空。",
    doubanUrl: "https://book.douban.com/subject/00000000/",
    rating: 9,
    status: "read",
    startDate: "2026-03-08",
    finishDate: "2026-03-21",
    reviewContent: "读完这本书之后的整体感受，可留空。",
  },
];
const TEMPLATE_NOTES = [
  {
    id: "note-001",
    bookId: "book-001",
    quoteContent: "这里是书摘内容。",
    pageNumber: 36,
    thoughtContent: "这里是对应的阅读想法，可留空。",
    createdAt: "2026-03-15 14:30:00",
  },
  {
    id: "note-002",
    bookId: "book-001",
    quoteContent: "这里是另一条书摘。",
    pageNumber: "",
    thoughtContent: "",
    createdAt: "2026-03-16 10:20:00",
  },
];

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadExcelTemplate() {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(TEMPLATE_BOOKS, { header: BOOK_COLUMNS }), "Books");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(TEMPLATE_NOTES, { header: NOTE_COLUMNS }), "Notes");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  saveBlob(new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "reading-journal-template.xlsx");
}

/** JSON 模板：与手账导入格式一致（books[].highlights[] + book_info），可直接导入 */
const TEMPLATE_JSON = {
  exported_at: "2026-01-01T00:00:00",
  source: "纸间书摘",
  book_count: 1,
  total_note_count: 2,
  books: [
    {
      book_id: "801",
      title: "示例书名",
      author: "示例作者",
      publisher: "示例出版社",
      read_status: "finished",
      finished_local_date: "2026-03-21",
      finished_at: "2026-03-21T10:00:00Z",
      source: "Kindle阅读器",
      tags: [],
      book_info: {
        summary: "书籍简介，可留空。",
        score: 50,
        isbn: "",
        publication_date: "2025-10",
      },
      note_count: 2,
      highlights: [
        {
          book_id: "801",
          book_title: "示例书名",
          content: "这里是书摘内容。",
          created_at: "2026-03-15T14:30:00Z",
          note_id: "9001",
          idea: "这里是对应的阅读想法，可留空。",
          position: "#86-86",
          position_unit: "pagination",
          tags: [],
        },
        {
          book_id: "801",
          book_title: "示例书名",
          content: "这里是另一条书摘。",
          created_at: "2026-03-16T10:20:00Z",
          note_id: "9002",
          idea: "",
          position: "",
          position_unit: "pagination",
          tags: [],
        },
      ],
    },
  ],
};

export function downloadJsonTemplate() {
  saveBlob(
    new Blob([JSON.stringify(TEMPLATE_JSON, null, 2)], { type: "application/json" }),
    "reading-journal-template.json",
  );
}
