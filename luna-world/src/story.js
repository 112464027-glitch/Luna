// 故事線：兩個實驗版本完全相同，只談月光與找路，不談健康內容。
// who：null 旁白、luna、kabut。shot 對應 world/Story.jsx 的鏡頭
export const OPENING = [
  { shot: 'calm', who: null, zh: '這裡是月光島。島上的月亮燈，每天為大家照亮道路。', id: 'Inilah Pulau Cahaya Bulan. Setiap hari, Lampu Bulan menerangi jalan untuk semua orang.' },
  { shot: 'rise', who: 'kabut', zh: '咕嚕咕嚕……好餓……有沒有亮晶晶的點心？', id: 'Kruyuk, kruyuk… lapar sekali… Ada camilan yang berkilau?' },
  { shot: 'eat', who: null, boom: ['啊嗚！', 'HAP!'], zh: '大霧怪 Kabut 一口吃掉了月亮燈！', id: 'Kabut, si monster kabut, melahap Lampu Bulan dalam satu gigitan!' },
  { shot: 'burp', who: 'kabut', boom: ['嗝～', 'Eeek~'], zh: '嗝！……咦？掉了五片？', id: 'Eeek! …Lho? Ada lima keping yang jatuh?' },
  { shot: 'luna', who: 'luna', zh: '糟了！沒有月光，大家都看不清楚路了。', id: 'Gawat! Tanpa cahaya bulan, semua orang sulit melihat jalan.' },
  { shot: 'wide', who: 'luna', zh: '五片月光掉在島上的五個區域。你願意幫忙找回來嗎？', id: 'Lima keping cahaya bulan jatuh di lima area pulau. Maukah kamu membantu mencarinya?' },
];
export const ENDING = [
  { shot: 'return', who: null, boom: ['叮！', 'TRING!'], zh: '五片月光合在一起，月亮燈又亮了！', id: 'Lima keping cahaya menyatu, dan Lampu Bulan menyala lagi!' },
  { shot: 'sorry', who: 'kabut', zh: '對不起……我只是肚子餓。', id: 'Maaf… aku cuma lapar.' },
  { shot: 'tea', who: 'luna', zh: '那就請你喝杯熱茶吧。月亮燈可不能吃喔！', id: 'Kalau begitu, minum teh hangat saja, ya. Lampu Bulan bukan camilan!' },
  { shot: 'party', who: null, zh: '月光島又亮起來了。你可以繼續自由逛逛。', id: 'Pulau Cahaya Bulan terang kembali. Kamu boleh terus berjalan-jalan.' },
];
// 每一區的任務；完成就得到一片月光
export const QUEST = {
  plaza: { zh: '看完今天的情境，按下「下一站」', id: 'Baca situasi hari ini, lalu pilih perhentian berikutnya' },
  village: { zh: '選一個主題來閱讀', id: 'Pilih dan baca satu topik' },
  station: { zh: '回答四個問題', id: 'Jawab empat pertanyaan' },
  clinic: { zh: '選出想問醫師的問題', id: 'Pilih pertanyaan untuk dokter' },
  hub: { zh: '問 Luna 一個問題', id: 'Ajukan satu pertanyaan kepada Luna' },
};
