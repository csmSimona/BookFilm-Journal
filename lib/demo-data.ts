import type { JournalDoc } from "./types";

export const DEFAULT_DOC: JournalDoc = {
  year: 2026,
  month: 11,
  theme: "在日常中寻找灵感",
  summary: "把喜欢的东西认真收好，是这个月最温柔的事。",
  favorite: "完美的日子",
  books: [
    {
      id: "book-01",
      title: "秋园",
      creator: "杨本芬",
      year: "2020",
      rating: 5,
      note: "一个普通女人的一生，被写得像一条缓慢的河。读到最后，忽然想起外婆的厨房。",
      cover: "/covers/book-autumn-garden.jpg",
    },
    {
      id: "book-02",
      title: "看不见的城市",
      creator: "伊塔洛·卡尔维诺",
      year: "1972",
      rating: 4.5,
      note: "每一座城市都是欲望的另一种写法。适合在夜里随手翻开一页。",
      cover: "/covers/book-invisible-cities.jpg",
    },
    {
      id: "book-03",
      title: "献给阿尔吉侬的花束",
      creator: "丹尼尔·凯斯",
      year: "1966",
      rating: 4.5,
      note: "聪明并没有让他更快乐。合上书以后，安静了很久。",
      cover: "/covers/book-flowers-algernon.jpg",
    },
  ],
  films: [
    {
      id: "film-01",
      title: "完美的日子",
      creator: "维姆·文德斯",
      year: "2023",
      rating: 5,
      note: "原来认真过好普通的一天，本身就是一件很了不起的事。",
      cover: "/covers/film-perfect-days.jpg",
    },
    {
      id: "film-02",
      title: "驾驶我的车",
      creator: "滨口龙介",
      year: "2021",
      rating: 4.5,
      note: "三个小时的车程，把没说出口的话都说完了。",
      cover: "/covers/film-drive-my-car.jpg",
    },
    {
      id: "film-03",
      title: "晒后假日",
      creator: "夏洛特·威尔斯",
      year: "2022",
      rating: 4.5,
      note: "像翻到一盒旧录像带，快乐里全是不舍。",
      cover: "/covers/film-aftersun.jpg",
    },
  ],
  music: [
    {
      id: "music-01",
      title: "12",
      creator: "坂本龍一",
      year: "2023",
      note: "像凌晨四点的房间，安静得能听见空气。",
      cover: "/covers/album-12.jpg",
    },
    {
      id: "music-02",
      title: "Loveless",
      creator: "My Bloody Valentine",
      year: "1991",
      note: "把噪音听成一层很厚的雾，走进去就不想出来。",
      cover: "/covers/album-loveless.jpg",
    },
    {
      id: "music-03",
      title: "The Köln Concert",
      creator: "Keith Jarrett",
      year: "1975",
      note: "写东西的时候放，琴声像有人替你留了一盏灯。",
      cover: "/covers/album-koln-concert.jpg",
    },
  ],
};

export function cloneDefaultDoc(): JournalDoc {
  return JSON.parse(JSON.stringify(DEFAULT_DOC)) as JournalDoc;
}
