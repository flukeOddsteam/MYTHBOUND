export const locales = {
  th: {
    studio:'สตูดิโอภาพสัตว์ตำนาน', title:'คลังภาพสัตว์ตำนาน', subtitle:'สำรวจรูปลักษณ์ การเคลื่อนไหว และชั้นพิกเซลของมิธลิงทั้งหก',
    section:'ห้องทดลองภาพ', live:'กำลังเคลื่อนไหว', paused:'หยุดชั่วคราว', pause:'หยุด', play:'เล่น',
    view:'มุมมอง', front:'ด้านหน้า', back:'ด้านหลัง', follower:'ผู้ติดตาม', icon:'ไอคอน',
    form:'ร่าง', scale:'ขนาด', wind:'แรงลม', layers:'ชั้นภาพ', capture:'ภาพพิกเซลต้นฉบับ',
    direction:'ทิศทาง', down:'ลง', up:'ขึ้น', left:'ซ้าย', right:'ขวา',
    footer:'สร้างด้วยพิกเซล • พิกัดจำนวนเต็ม • ไม่ใช้ภาพภายนอก',
    fire:'ไฟ',spirit:'วิญญาณ',water:'น้ำ',windType:'ลม',light:'แสง',earth:'ดิน',shadow:'เงา',nature:'ธรรมชาติ',neutral:'ปกติ'
  },
  en: {
    studio:'Mythling field studio', title:'Mythling atlas', subtitle:'Explore the forms, motion and pixel layers of six mythic companions.',
    section:'Sprite laboratory', live:'Animation live', paused:'Animation paused', pause:'Pause', play:'Play',
    view:'View', front:'Front', back:'Back', follower:'Follower', icon:'Icon',
    form:'Form', scale:'Scale', wind:'Wind', layers:'layers', capture:'Native pixel art',
    direction:'Direction', down:'Down', up:'Up', left:'Left', right:'Right',
    footer:'Code drawn pixels • Integer coordinates • No external art',
    fire:'Fire',spirit:'Spirit',water:'Water',windType:'Wind',light:'Light',earth:'Earth',shadow:'Shadow',nature:'Nature',neutral:'Neutral'
  }
} as const;
export type Locale = keyof typeof locales;
