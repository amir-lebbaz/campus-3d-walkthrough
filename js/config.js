// Real-world campus grid orientation (33.7769, 2.8253)
// +u = SW -> NE, +v = NW -> SE (toward main highway frontage)
export const GRID_ANGLE = (42 * Math.PI) / 180;
export const COS_G = Math.cos(GRID_ANGLE);
export const SIN_G = Math.sin(GRID_ANGLE);

export function gridToWorld(u, v) {
  return {
    x: u * COS_G + v * SIN_G,
    z: -u * SIN_G + v * COS_G,
  };
}

export function worldToGrid(x, z) {
  return {
    u: x * COS_G - z * SIN_G,
    v: x * SIN_G + z * COS_G,
  };
}

export const CAMPUS_BOUNDS = {
  minU: -115,
  maxU: 130,
  minV: -108,
  maxV: 108,
};

export const DEFAULT_LANDMARKS = [
  {
    "id": "gate",
    "nameAr": "البوابة الرئيسية",
    "nameEn": "Main Entrance",
    "u": 0.49,
    "v": 101.37,
    "w": 20,
    "d": 6,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": -12
    },
    "yaw": 3.8746,
    "kind": "gate"
  },
  {
    "id": "admin-mx689u0u",
    "nameAr": "المجمع الاداري",
    "nameEn": "Admin Block",
    "u": 29.97,
    "v": 34.42,
    "w": 22,
    "d": 10,
    "h": 15,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "admin"
  },
  {
    "id": "amphi-mx68fc04",
    "nameAr": "مدرج_C",
    "nameEn": "New Amphi",
    "u": 69.74,
    "v": -0.32,
    "w": 8,
    "d": 8,
    "h": 9,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "amphi-mx68gxxq",
    "nameAr": "مدرج_B",
    "nameEn": "New Amphi",
    "u": 69.85,
    "v": -10.17,
    "w": 8,
    "d": 8,
    "h": 9,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "amphi-mx68hjgu",
    "nameAr": "مدرج _A",
    "nameEn": "New Amphi",
    "u": 69.88,
    "v": -20.32,
    "w": 8,
    "d": 8,
    "h": 9,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "amphi-mx68j9av",
    "nameAr": "مدرج_D",
    "nameEn": "New Amphi",
    "u": 68.5,
    "v": 27.8,
    "w": 8,
    "d": 8,
    "h": 9,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "amphi-mx68kanq",
    "nameAr": "مدرج_E",
    "nameEn": "New Amphi",
    "u": 68.37,
    "v": 37.95,
    "w": 8,
    "d": 8,
    "h": 9,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "amphi-mx68kkb0",
    "nameAr": "مدرج_F",
    "nameEn": "New Amphi",
    "u": 68.41,
    "v": 48.11,
    "w": 8,
    "d": 8,
    "h": 9,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "classrooms-mx68m6qd",
    "nameAr": "كلية العلوم - المجمع البيداغوجي_B",
    "nameEn": "Classrooms",
    "u": 41.44,
    "v": 73.66,
    "w": 16,
    "d": 18,
    "h": 15,
    "rot": 180,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "classrooms-mx692uo7",
    "nameAr": "قاعات تدريس",
    "nameEn": "Classrooms",
    "u": 49.59,
    "v": 29.12,
    "w": 20,
    "d": 16,
    "h": 15,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "classrooms-mx696m8t",
    "nameAr": "كلية العلوم - المجمع البيداغوجي_B",
    "nameEn": "Classrooms",
    "u": 28.33,
    "v": 65.33,
    "w": 22,
    "d": 10,
    "h": 15,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "courtyard-mx697lei",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": 49.39,
    "v": 45.41,
    "w": 14,
    "d": 14,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "labs-mx69bwhx",
    "nameAr": "مخبر جديد",
    "nameEn": "New Lab",
    "u": 67.62,
    "v": 79.39,
    "w": 26,
    "d": 14,
    "h": 12,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "labs"
  },
  {
    "id": "labs-mx69cgfg",
    "nameAr": "مجمع مخابر قسم هندسة ميكانيكية",
    "nameEn": "New Lab",
    "u": 91.42,
    "v": 85.97,
    "w": 22,
    "d": 10,
    "h": 12,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "labs"
  },
  {
    "id": "amphi-mx69ddm5",
    "nameAr": "مدرج_G",
    "nameEn": "New Amphi",
    "u": 89.8,
    "v": 27.04,
    "w": 8,
    "d": 8,
    "h": 9,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "amphi-mx69e5sw",
    "nameAr": "مدرج جديد",
    "nameEn": "New Amphi",
    "u": 89.74,
    "v": 39.08,
    "w": 10,
    "d": 10,
    "h": 9,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "classrooms-mx69g90u",
    "nameAr": "كلية الرياضيات و الاعلام الالي",
    "nameEn": "Classrooms",
    "u": 91.91,
    "v": -10.69,
    "w": 22,
    "d": 12,
    "h": 15,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "labs-mx69gqjh",
    "nameAr": "مخبر جديد",
    "nameEn": "New Lab",
    "u": 96.14,
    "v": -30.7,
    "w": 24,
    "d": 12,
    "h": 15,
    "rot": 180,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "labs"
  },
  {
    "id": "courtyard-mx69hde4",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": 110.82,
    "v": -9.2,
    "w": 18,
    "d": 18,
    "h": 6,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "courtyard-mx69imkd",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": 51.95,
    "v": -7.71,
    "w": 22,
    "d": 22,
    "h": 7.5,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "classrooms-mx69iued",
    "nameAr": "كلية العلوم -المجمع البيداغوجي_A",
    "nameEn": "Classrooms",
    "u": 29.47,
    "v": -6.12,
    "w": 28,
    "d": 18,
    "h": 15,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "classrooms-mx69jdmd",
    "nameAr": "كلية العلوم -المجمع البيداغوجي_A",
    "nameEn": "Classrooms",
    "u": 39.2,
    "v": -29.96,
    "w": 28,
    "d": 18,
    "h": 15,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "courtyard-mx69klni",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": 109.73,
    "v": 55.6,
    "w": 28,
    "d": 28,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "classrooms-mx69l86d",
    "nameAr": "قاعات تدريس",
    "nameEn": "Classrooms",
    "u": 110.83,
    "v": 26.48,
    "w": 20,
    "d": 14,
    "h": 15,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "classrooms-mx69u5v3",
    "nameAr": "st unjinior",
    "nameEn": "Classrooms",
    "u": -85.56,
    "v": 48.56,
    "w": 34,
    "d": 26,
    "h": 16.5,
    "rot": 180,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "admin-mx69wmv3",
    "nameAr": "نيابة رئاسة الجامعة المكلفة بالبحث العلمي",
    "nameEn": "Admin Block",
    "u": -2.47,
    "v": 47.6,
    "w": 18,
    "d": 10,
    "h": 16.5,
    "rot": 345,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "admin"
  },
  {
    "id": "amphi-mx69yddx",
    "nameAr": "النادي",
    "nameEn": "New Amphi",
    "u": 4.6,
    "v": 26.54,
    "w": 14,
    "d": 12,
    "h": 6,
    "rot": 270,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "courtyard-mx69z0om",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": -17.16,
    "v": 23.59,
    "w": 16,
    "d": 18,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "amphi-mx69z5ib",
    "nameAr": "الذكاء الاصطناعي",
    "nameEn": "New Amphi",
    "u": -40.37,
    "v": 23.48,
    "w": 18,
    "d": 12,
    "h": 12,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "admin-mx6a4hfg",
    "nameAr": "مبنى إداري",
    "nameEn": "Admin Block",
    "u": -35.29,
    "v": 47.13,
    "w": 26,
    "d": 10,
    "h": 16.5,
    "rot": 195,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "admin"
  },
  {
    "id": "courtyard-mx6a8rx1",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": -87.98,
    "v": 19.49,
    "w": 50,
    "d": 18,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "classrooms-mx6acf8d",
    "nameAr": "المكتبة المركزية",
    "nameEn": "Classrooms",
    "u": -13.97,
    "v": -5.84,
    "w": 40,
    "d": 20,
    "h": 18,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "courtyard-mx6adeno",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": -35.75,
    "v": -30.74,
    "w": 30,
    "d": 20,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "courtyard-mx6advy7",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": -4.02,
    "v": -31.14,
    "w": 30,
    "d": 20,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 23
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "classrooms-mx6aio65",
    "nameAr": "المطعم",
    "nameEn": "Classrooms",
    "u": -5.87,
    "v": -55.76,
    "w": 30,
    "d": 16,
    "h": 13.5,
    "rot": 180,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "labs-mx6ak071",
    "nameAr": "مجمع مخابر البحث",
    "nameEn": "New Lab",
    "u": -18.31,
    "v": -88.53,
    "w": 32,
    "d": 20,
    "h": 9,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "labs"
  },
  {
    "id": "gate-mx6avx1h",
    "nameAr": "بوابة جديدة",
    "nameEn": "Gate",
    "u": 122.17,
    "v": -57.18,
    "w": 20,
    "d": 6,
    "h": 9,
    "rot": 90,
    "teleportOffset": {
      "du": 0,
      "dv": 9
    },
    "yaw": 3.8746,
    "kind": "gate"
  },
  {
    "id": "amphi-mx6b1hto",
    "nameAr": "amphi sport A",
    "nameEn": "New Amphi",
    "u": 113.92,
    "v": -67.42,
    "w": 6,
    "d": 8,
    "h": 9,
    "rot": 225,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "amphi-mx6b1z9j",
    "nameAr": "amphi sport B",
    "nameEn": "New Amphi",
    "u": 99.98,
    "v": -74.26,
    "w": 8,
    "d": 12,
    "h": 9,
    "rot": 45,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "amphi"
  },
  {
    "id": "classrooms-mx6b3vba",
    "nameAr": "معهد العلوم وتقنيات النشاطات البدنية",
    "nameEn": "Classrooms",
    "u": 110.14,
    "v": -91.5,
    "w": 18,
    "d": 12,
    "h": 15,
    "rot": 345,
    "teleportOffset": {
      "du": 0,
      "dv": 16
    },
    "yaw": 3.8746,
    "kind": "classrooms"
  },
  {
    "id": "admin-mx6b4l1h",
    "nameAr": "مكتبة المعهد",
    "nameEn": "Admin Block",
    "u": 78.62,
    "v": -84.81,
    "w": 22,
    "d": 14,
    "h": 13.5,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "admin"
  },
  {
    "id": "admin-mx6b4ubj",
    "nameAr": "المسبح",
    "nameEn": "Admin Block",
    "u": 78.29,
    "v": -65.87,
    "w": 18,
    "d": 8,
    "h": 12,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "admin"
  },
  {
    "id": "courtyard-mx7lrz0i",
    "nameAr": "ساحة جديدة",
    "nameEn": "Courtyard",
    "u": 18.09,
    "v": -14.22,
    "w": 4,
    "d": 33,
    "h": 3.5,
    "rot": 0,
    "teleportOffset": {
      "du": 0,
      "dv": 17
    },
    "yaw": 3.8746,
    "kind": "courtyard"
  },
  {
    "id": "admin-mx7lup2q",
    "nameAr": "مصلي الذكور",
    "nameEn": "Admin",
    "u": 1.17,
    "v": 16.14,
    "w": 6,
    "d": 6,
    "h": 6.5,
    "rot": 180,
    "teleportOffset": {
      "du": 0,
      "dv": 12
    },
    "yaw": 3.8746,
    "kind": "admin"
  },
  {
    "id": "labs-mx7m9gkq",
    "nameAr": "وحدة البحث في النباتات الطبية",
    "nameEn": "Lab",
    "u": -91.8,
    "v": -78.54,
    "w": 30,
    "d": 22,
    "h": 14,
    "rot": 225,
    "teleportOffset": {
      "du": 0,
      "dv": 13
    },
    "yaw": 3.8746,
    "kind": "labs"
  },
  {
    "id": "admin-mx7ml9gt",
    "nameAr": "مصلى ايناث",
    "nameEn": "Admin",
    "u": 8.72,
    "v": 16.09,
    "w": 7,
    "d": 5,
    "h": 6.5,
    "rot": 180,
    "teleportOffset": {
      "du": 0,
      "dv": 12
    },
    "yaw": 3.8746,
    "kind": "admin"
  }
];

export const DEFAULT_ROADS = [
  {
    "id": "road-mx681vdg",
    "u": 0.46,
    "v": 94.33,
    "length": 26.64,
    "width": 6.66,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx682qjh",
    "u": 7.75,
    "v": 78.46,
    "length": 21.26,
    "width": 5.31,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx68319o",
    "u": 16.21,
    "v": 67.64,
    "length": 26.24,
    "width": 6.56,
    "rot": 270,
    "type": "road"
  },
  {
    "id": "road-mx687s6e",
    "u": 16.05,
    "v": 45.26,
    "length": 26.24,
    "width": 6.56,
    "rot": 270,
    "type": "road"
  },
  {
    "id": "road-mx68e7ni",
    "u": 16.28,
    "v": 23.67,
    "length": 26.24,
    "width": 6.56,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx68elst",
    "u": 48.26,
    "v": 13.08,
    "length": 61.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx68zrd1",
    "u": 103.09,
    "v": 12.96,
    "length": 41.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx698134",
    "u": 80.38,
    "v": 34.36,
    "length": 26.24,
    "width": 6.56,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx698rs9",
    "u": 80.43,
    "v": 60.44,
    "length": 26.24,
    "width": 6.56,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx69a1x2",
    "u": 80.58,
    "v": 85.43,
    "length": 25.98,
    "width": 6.5,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx69etha",
    "u": 80.39,
    "v": 10.23,
    "length": 25.98,
    "width": 6.5,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx69fkyc",
    "u": 80.49,
    "v": -14.74,
    "length": 26.24,
    "width": 6.56,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx69mfv8",
    "u": 13.54,
    "v": 7.21,
    "length": 9.68,
    "width": 4.84,
    "rot": 300,
    "type": "road"
  },
  {
    "id": "road-mx69mz8y",
    "u": 11.17,
    "v": -5.21,
    "length": 19.13,
    "width": 4.78,
    "rot": 270,
    "type": "road"
  },
  {
    "id": "road-mx69qzm6",
    "u": -13.22,
    "v": 75.72,
    "length": 23.62,
    "width": 5.9,
    "rot": 345,
    "type": "road"
  },
  {
    "id": "road-mx69rl9s",
    "u": -33.39,
    "v": 70.03,
    "length": 23.38,
    "width": 5.85,
    "rot": 165,
    "type": "road"
  },
  {
    "id": "road-mx69ryva",
    "u": -55.53,
    "v": 67.28,
    "length": 23.62,
    "width": 5.9,
    "rot": 180,
    "type": "road"
  },
  {
    "id": "road-mx69v0yl",
    "u": -84.69,
    "v": 67.01,
    "length": 35.13,
    "width": 6.28,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx69ztxb",
    "u": 6.73,
    "v": 36.22,
    "length": 12.61,
    "width": 4.47,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6a0v04",
    "u": -6.7,
    "v": 36.4,
    "length": 15.34,
    "width": 4.4,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6a1pte",
    "u": -22.64,
    "v": 36.05,
    "length": 19.13,
    "width": 4.78,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6a277o",
    "u": -41.4,
    "v": 35.82,
    "length": 19.13,
    "width": 4.78,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6a2wtd",
    "u": -55.71,
    "v": 44.4,
    "length": 40,
    "width": 8.5,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6a9i1t",
    "u": -1.46,
    "v": 9.72,
    "length": 29.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6aa1nb",
    "u": -29.22,
    "v": 9.48,
    "length": 29.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6aahv0",
    "u": -50.26,
    "v": 9.54,
    "length": 17.83,
    "width": 7.79,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6aaxhx",
    "u": -55.2,
    "v": 16.69,
    "length": 17.15,
    "width": 8.57,
    "rot": 270,
    "type": "road"
  },
  {
    "id": "road-mx6abp4v",
    "u": -55.58,
    "v": -10.16,
    "length": 32.4,
    "width": 8.1,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6aby91",
    "u": -55.5,
    "v": -41.99,
    "length": 32.4,
    "width": 8.1,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6af52f",
    "u": -55.36,
    "v": -74.18,
    "length": 32.4,
    "width": 8.1,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6ag3pj",
    "u": -40.72,
    "v": -44.99,
    "length": 26.24,
    "width": 6.56,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6agqbo",
    "u": -15.94,
    "v": -45,
    "length": 25.98,
    "width": 6.5,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6ai0o7",
    "u": -0.33,
    "v": -44.77,
    "length": 23.62,
    "width": 5.9,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6ajb7g",
    "u": 11.26,
    "v": -22.69,
    "length": 18.94,
    "width": 4.74,
    "rot": 270,
    "type": "road"
  },
  {
    "id": "road-mx6al311",
    "u": 11.22,
    "v": -41.68,
    "length": 19.13,
    "width": 4.78,
    "rot": 270,
    "type": "road"
  },
  {
    "id": "road-mx6am7qx",
    "u": 11.23,
    "v": -60.08,
    "length": 19.13,
    "width": 4.78,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6amop4",
    "u": 11.08,
    "v": -78.88,
    "length": 19.13,
    "width": 4.78,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6anvle",
    "u": 5.25,
    "v": -66.13,
    "length": 11.18,
    "width": 4.4,
    "rot": 150,
    "type": "road"
  },
  {
    "id": "road-mx6aoqb1",
    "u": -6.08,
    "v": -69.07,
    "length": 15.5,
    "width": 4,
    "rot": 180,
    "type": "road"
  },
  {
    "id": "road-mx6apl6t",
    "u": -19.32,
    "v": -65.33,
    "length": 15.5,
    "width": 4,
    "rot": 210,
    "type": "road"
  },
  {
    "id": "road-mx6aqwjx",
    "u": -9.8,
    "v": -75.66,
    "length": 15.5,
    "width": 4,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6asdoe",
    "u": -72.4,
    "v": -44.37,
    "length": 26.24,
    "width": 6.56,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6asrho",
    "u": -73.77,
    "v": 4.27,
    "length": 29.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6aszxp",
    "u": -102.71,
    "v": 4.25,
    "length": 29.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6atls9",
    "u": -98.42,
    "v": -44.02,
    "length": 26.24,
    "width": 6.56,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6azrqc",
    "u": 106.09,
    "v": -58.03,
    "length": 29.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6b08cc",
    "u": 78.58,
    "v": -58.05,
    "length": 29.16,
    "width": 7.29,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6b2d8u",
    "u": 91.82,
    "v": -74.57,
    "length": 26.24,
    "width": 6.56,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6b80l9",
    "u": 63.77,
    "v": -67.78,
    "length": 26.24,
    "width": 6.56,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6b8ead",
    "u": 63.81,
    "v": -92.02,
    "length": 25.98,
    "width": 6.5,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6b99yp",
    "u": 51.41,
    "v": -57.41,
    "length": 19.13,
    "width": 4.78,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6b9kdi",
    "u": 32.8,
    "v": -57.35,
    "length": 19.13,
    "width": 4.78,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6b9se5",
    "u": 19.1,
    "v": -57.3,
    "length": 18.75,
    "width": 4.84,
    "rot": 0,
    "type": "road"
  },
  {
    "id": "road-mx6bbl7j",
    "u": 79.07,
    "v": -34.95,
    "length": 15.5,
    "width": 4,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6bcq5x",
    "u": 76.8,
    "v": -50.55,
    "length": 17.22,
    "width": 4.3,
    "rot": 105,
    "type": "road"
  },
  {
    "id": "road-mx6bofgt",
    "u": -5.29,
    "v": 24.05,
    "length": 23.15,
    "width": 5.79,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx6bp1li",
    "u": -30.51,
    "v": 22.93,
    "length": 23.62,
    "width": 5.9,
    "rot": 90,
    "type": "road"
  },
  {
    "id": "road-mx7mdla1",
    "u": 28.62,
    "v": 42.8,
    "length": 52,
    "width": 16.5,
    "rot": 90,
    "type": "walkway"
  },
  {
    "id": "road-mx7mebi8",
    "u": 104.17,
    "v": 29.45,
    "length": 40,
    "width": 24,
    "rot": 0,
    "type": "walkway"
  },
  {
    "id": "road-mx7mf3dn",
    "u": -19.74,
    "v": 51.02,
    "length": 60,
    "width": 24,
    "rot": 0,
    "type": "walkway"
  },
  {
    "id": "road-mx7mf6h7",
    "u": -81.91,
    "v": 41.76,
    "length": 40,
    "width": 24,
    "rot": 0,
    "type": "walkway"
  },
  {
    "id": "road-mx7mf9lx",
    "u": 195.96,
    "v": 31.11,
    "length": 40,
    "width": 8,
    "rot": 0,
    "type": "walkway"
  }
];

export function getLandmarkBounds(lm) {
  const rad = ((lm.rot || 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  const halfU = (lm.w * c + lm.d * s) / 2;
  const halfV = (lm.w * s + lm.d * c) / 2;
  return {
    minU: lm.u - halfU,
    maxU: lm.u + halfU,
    minV: lm.v - halfV,
    maxV: lm.v + halfV,
  };
}

export const PALETTE = {
  sandGround: 0xd9b99b,
  grass: 0x5c9e3e,
  asphalt: 0x3b4454,
  pavement: 0xd1d8e0,
  curb: 0x94a3b8,
  plazaAccent: 0xe2e8f0,
  wallCream: 0xf5ebe0,
  wallSand: 0xe3d5ca,
  wallTerracotta: 0xd4a373,
  wallWhite: 0xf8fafc,
  accentBlue: 0x1e6091,
  accentTeal: 0x0f766e,
  accentTerracotta: 0xc2410c,
  roofSlate: 0x334155,
  glass: 0x38bdf8,
  wood: 0x8d5524,
  trunk: 0x6d4c41,
  leaf1: 0x2e7d32,
  palmLeaf: 0x3f8f29,
  metal: 0x475569,
  water: 0x0ea5e9,
  trackRed: 0xb91c1c,
};
