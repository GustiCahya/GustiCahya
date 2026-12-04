export interface WaterRegion {
  top: number;
  halfWidth: number;
  widening: number;
}

export interface AerisPicture {
  index: number; // 1-based (#1 to #33)
  title: string;
  description: string;
  cardLine: string;
  heightM: number;
  url4096: string;
  water?: WaterRegion;
}

export interface AerisChapter {
  id: string;
  label: string;
  lines: [string, string];
  residenceName: string;
  residenceNote: string;
  startIndex: number; // 0-based inclusive
  endIndex: number; // 0-based inclusive
}

export type ImageSize = 512 | 1024 | 2048 | 4096;

const QUALITY_BY_SIZE: Record<ImageSize, number> = {
  512: 72,
  1024: 80,
  2048: 78,
  4096: 74,
};

export const HOTEL_VILLA_CONFIG = {
  brand: "AERIS",
  subBrand: "SKY HOMES",
  whatsappNumber: "62817777480",
  whatsappDisplay: "+62 817-777-480",
} as const;

export const CHAPTERS: AerisChapter[] = [
  {
    id: "tower",
    label: "01 · The Tower",
    lines: ["Fall Into", "the Sky"],
    residenceName: "Sky Penthouse, Level 52",
    residenceNote:
      "52nd-floor glass penthouse with 25 m heated rooftop pool, sky lounge, walnut library, and west-facing balcony.",
    startIndex: 0,
    endIndex: 16,
  },
  {
    id: "hills",
    label: "02 · The Hills",
    lines: ["Follow", "the Light"],
    residenceName: "Hilltop Ridge Estate",
    residenceNote:
      "Cypress-lined arrival overlooking the valley and river bend under late golden hour.",
    startIndex: 17,
    endIndex: 20,
  },
  {
    id: "villa",
    label: "03 · The Villa",
    lines: ["Every Door", "Stands Open"],
    residenceName: "Villa Aeris Courtyard & Salon",
    residenceNote:
      "Limestone hall, reflecting courtyard pool, jasmine loggia, and vaulted garden salon.",
    startIndex: 21,
    endIndex: 27,
  },
  {
    id: "shore",
    label: "04 · The Shore",
    lines: ["Arrive at", "the Water"],
    residenceName: "Over-Water Glass Pavilion",
    residenceNote:
      "Terraced garden steps to a private timber jetty and timber-lined pavilion above open sea.",
    startIndex: 28,
    endIndex: 32,
  },
];

export const PICTURES: AerisPicture[] = [
  {
    index: 1,
    title: "Open Water",
    description: "open sea at golden hour, a city tiny on a dead-level horizon",
    cardLine: "The city on the horizon",
    heightM: 3,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103446_39e5a1bc-2fa3-48d5-aca2-a97e1a815f3c.c4e94cc146d2bd7587499732b90e3a48c6e6bf4eda81f4b94c1fbc11d1091133.png&w=4096&q=74",
    water: { top: 0.59, halfWidth: 1.0, widening: 0.0 },
  },
  {
    index: 2,
    title: "The Bay",
    description:
      "the bay: the skyline as a band across the middle, the tall tower in its centre",
    cardLine: "Skyline at golden hour",
    heightM: 14,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103440_b28d0ac0-0910-4f65-b668-d4bead225635.ae3366e27f4bd0f5691e803b2db940b2de607c9ef66debcc00a132d3439c68eb.png&w=4096&q=74",
    water: { top: 0.675, halfWidth: 1.0, widening: 0.0 },
  },
  {
    index: 3,
    title: "The Waterfront",
    description:
      "the waterfront, the slender AERIS tower standing above everything else",
    cardLine: "Riverside promenade",
    heightM: 46,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103431_99a9afa1-01cb-4840-aad7-826a42cbdca4.8d2575e36404ef67ab4c740df8fab43a4ab592e17fa60c5f0c61754a92151584.png&w=4096&q=74",
    water: { top: 0.835, halfWidth: 1.0, widening: 0.0 },
  },
  {
    index: 4,
    title: "AERIS Tower",
    description: "the upper half of the tower, its rooftop terrace at the top",
    cardLine: "52 floors of sky homes",
    heightM: 150,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103423_26f27d31-ec6d-43d8-9693-74718fc3dc21.c0e8028a5e1a7932c7d5716afd6e325b214bf37e613ee9d7f902fdcbb1804e27.png&w=4096&q=74",
  },
  {
    index: 5,
    title: "The Crown",
    description:
      "drone view of the whole rooftop terrace: pool, glass pavilion, the tower's top floors below",
    cardLine: "Rooftop terrace, level 52",
    heightM: 234,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103415_609887b7-dde0-4583-a14b-ba58b7be63c7.449711641320bf42bdb79b0f42f47568b22911a3dcf154028de8af86e34eb3ae.png&w=4096&q=74",
  },
  {
    index: 6,
    title: "Infinity Pool",
    description:
      "the rooftop infinity pool running to a glass penthouse pavilion, decks, loungers, the city far below",
    cardLine: "Heated, 25 m, level 52",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103409_1673393f-ca7b-43a8-9cc5-d94b67b36524.f72ce73207e157336b216f5620f437129ee5502d0bc4f8f82c28ac20f49ba471.png&w=4096&q=74",
    water: { top: 0.735, halfWidth: 0.24, widening: 1.05 },
  },
  {
    index: 7,
    title: "Pool Pavilion",
    description: "the pavilion's open glass doorway, the sky lounge inside",
    cardLine: "Sliding glass front",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_102504_9eb4d1f7-b5ce-4c86-b953-9b9d9f4c1b26.0bdd8a1a3b8a34791211c38c9187ba9813ba6709dd31009cb92053db315871e8.png&w=4096&q=74",
  },
  {
    index: 8,
    title: "Sky Lounge",
    description:
      "the penthouse sky lounge: two cream sofas, stone table, city through the side windows",
    cardLine: "Double-aspect living",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103401_c60a4fd1-b56c-4e70-b4ec-8f8d10eb5e78.6ba8af55c6b59d1142294bddb1b26efc7ab3b08b08db4339f8a65038553bf88e.png&w=4096&q=74",
  },
  {
    index: 9,
    title: "Travertine Portal",
    description:
      "a travertine portal in the lounge's end wall, the dining room through it",
    cardLine: "Lounge to dining",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103353_3d928954-7c51-4e5b-b69c-53a088732844.9291bd559803c3f14e9454d749180306ef620f1a8ecdb260d2c3c201a1647d3f.png&w=4096&q=74",
  },
  {
    index: 10,
    title: "Dining Room",
    description:
      "the dining room: long stone table, glass pendants, sunset city through the glass wall",
    cardLine: "A table for twelve",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103346_2f9425fe-8f9f-4fcc-92c8-ff52e32a0fc5.b2d601c7813d50e33abe2983722ed2d3db7855a5495cd29c62c7b30975826580.png&w=4096&q=74",
  },
  {
    index: 11,
    title: "Bronze Doors",
    description:
      "bronze-framed glass double doors, the gallery corridor through them",
    cardLine: "Dining to gallery",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103341_d3c9bbae-afb7-4858-9d45-0d2966f5a494.77e889da7fa02ef020ce490799f7c168d77b41a7539742dfbf83355dbeee3329.png&w=4096&q=74",
  },
  {
    index: 12,
    title: "The Gallery",
    description:
      "the gallery corridor: wood panelling, textured stone, sculptures in lit niches",
    cardLine: "Art corridor",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103334_00750ec4-99ed-4b5e-a538-550060a67502.041b258acf4a373dfbe53c5ac44a654dcd80383d29c7939abf345519b40901ad.png&w=4096&q=74",
  },
  {
    index: 13,
    title: "Library Door",
    description:
      "a stone-framed doorway at the end of the gallery, the library through it",
    cardLine: "Bronze-edged stone",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103328_5a5f7ff9-f244-4e6d-9875-728ec5388c05.0cb20612a8c336cb197200088b1c3589f7fb6b522fa6355201a35a5516983d1f.png&w=4096&q=74",
  },
  {
    index: 14,
    title: "The Library",
    description:
      "the library: walnut shelves floor to ceiling, rolling ladder, two sofas",
    cardLine: "Walnut shelving",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103321_c14b5a5c-82b6-48a0-89d6-7f84708e7e04.aa8d0acc27b9dae373c13c542bed30a5aaaa5b69332244d10208d0fc60c47c49.png&w=4096&q=74",
  },
  {
    index: 15,
    title: "Suite Door",
    description:
      "a walnut doorway between bookshelves, the bedroom suite through it",
    cardLine: "Library to suite",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103315_e3640c3e-4a2e-4e6f-8254-16efdc1ff463.8716d8af271b7f31ae7de1345b2a7df5c90defc08410746e44b3bab85ce1bab1.png&w=4096&q=74",
  },
  {
    index: 16,
    title: "Primary Suite",
    description:
      "the primary suite: walnut panelling, low bed, lounge chair, open balcony doorway",
    cardLine: "West-facing bedroom",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103307_a41621af-980c-4180-9232-e2fd9e3119e0.ed3c1bda28948abd99586c0602520bb8ad8cb91ae00aa2bba1f0ee631ba086dd.png&w=4096&q=74",
  },
  {
    index: 17,
    title: "The Balcony",
    description:
      "the balcony doorway with sheer linen curtains, the valley beyond",
    cardLine: "Open to the valley",
    heightM: 212,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103302_3256e3b1-c800-4a6c-95ad-eacaedc5b44b.6156a6d7066f14ce859f11559ab80dda1ee8d3b7ddbda19f96d7a60076e9e765.png&w=4096&q=74",
  },
  {
    index: 18,
    title: "The Valley",
    description:
      "a wide valley at golden hour: hills, vineyards, a river bend, a town's rooftops",
    cardLine: "Hills beyond the river",
    heightM: 204,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103255_4a21f703-5572-4505-aaba-5ab6333c00d9.27ef53e9b4199e349b17d9325b049ee646599e1fd6fa536185a6e09107a7c32a.png&w=4096&q=74",
  },
  {
    index: 19,
    title: "The Hills",
    description:
      "rolling hills, the villa on its hilltop, a cypress-lined drive, vineyards",
    cardLine: "Vineyards and cypress",
    heightM: 168,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103249_5386266d-8f7e-4c97-94fc-b062cefcfa59.8faffc69f496e4debdd710671edc619532e9d0ffcf0af30af5cb6d4527b1ad4f.png&w=4096&q=74",
  },
  {
    index: 20,
    title: "Hilltop Estate",
    description:
      "the whole villa on its hill: wings, terracotta roofs, olive and cypress trees, garden steps",
    cardLine: "Cypress-lined drive",
    heightM: 96,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103243_ad090375-a654-4851-83b4-b26b90eb27a9.c20bc1fa80f64f1ad336ecccdf5310128a82e4bb437c0e94f17d511bcc4e274f.png&w=4096&q=74",
  },
  {
    index: 21,
    title: "Villa Aeris",
    description:
      "the villa's entrance front: open oak doors, arched windows, old olive trees",
    cardLine: "Stone, oak and olive",
    heightM: 44,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103236_99475e3a-d4ab-47ca-9945-f4b21aafe62e.065f0039bffc1ab74730bf462418842af5a34e2fbae61f527a125293107a4569.png&w=4096&q=74",
  },
  {
    index: 22,
    title: "Front Door",
    description:
      "the front door wide open, lanterns, potted olive and lemon trees, the hall inside",
    cardLine: "Oak, three metres tall",
    heightM: 42,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103223_6002d5b4-d51c-450c-87c1-44d5090bc5d4.9bc66429a612d621eb0c41221100b8027d8db0231bfbf6056d632f6ca8e9207c.png&w=4096&q=74",
  },
  {
    index: 23,
    title: "Entrance Hall",
    description:
      "the entrance hall: limestone floor, stone stair with iron balustrade, hanging lanterns",
    cardLine: "Limestone and iron",
    heightM: 42,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103216_3b404b5b-581b-417d-a05a-26545aa2f8bb.563cae22dc1bdb146848414e5136f84b815a9878b2091c7c6bc916b8740cb5e0.png&w=4096&q=74",
  },
  {
    index: 24,
    title: "Courtyard Door",
    description:
      "a tall stone doorway with heavy wooden leaves, the courtyard through it",
    cardLine: "Hall to courtyard",
    heightM: 42,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103209_4170fd84-8e5c-47c9-b789-1f2d154d103a.f2e0f08b4230f4dbc7b8fc250295c9d88495baaddfd53a725369554cf5bc02b4.png&w=4096&q=74",
  },
  {
    index: 25,
    title: "The Courtyard",
    description:
      "the courtyard: reflecting pool with stepping stones, olive trees, stone arches",
    cardLine: "Reflecting pool",
    heightM: 42,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103203_50a076f1-d8f7-40e4-ab36-0eb82f5fdbc9.116cbbde90a17ede5704100456896343237b0cda7696310feb04d9e04f9975c5.png&w=4096&q=74",
  },
  {
    index: 26,
    title: "The Loggia",
    description:
      "a limestone loggia opening with jasmine and iron lanterns, the garden salon inside",
    cardLine: "Jasmine and lantern light",
    heightM: 42,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103155_bc51a92b-9f5f-4af0-9fc6-84abfc30e1ca.24a7e1cea248c88bd56419b7619ce1db324349720799128b47a9a1898e0b1fa9.png&w=4096&q=74",
  },
  {
    index: 27,
    title: "Garden Salon",
    description:
      "the garden salon: vaulted plaster ceiling, cream sofas, travertine table, open steel doors",
    cardLine: "Vaulted plaster ceiling",
    heightM: 42,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103149_9c415bc5-709e-42e1-9ad3-5266a1a14cc6.cec9755c9e7b73f9212092dbbc0716c591380b7ea6d1a1d7aed4cff9d0ad6225.png&w=4096&q=74",
  },
  {
    index: 28,
    title: "Garden Doors",
    description: "steel-framed glass doors folded open onto the garden",
    cardLine: "Steel and glass",
    heightM: 42,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103140_fce451c0-31d1-43c6-899f-b186b84224e3.b6b486a4dd3f5e09b0985d77506799e516b8871ada3a991c752678b0677158b7.png&w=4096&q=74",
  },
  {
    index: 29,
    title: "Terraced Garden",
    description:
      "the terraced garden: stone steps down to the water, bougainvillea, lavender, cypress",
    cardLine: "Steps down to the water",
    heightM: 30,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103134_58cdac9d-4ee1-404d-9d77-da1eec44a0b5.cfa4454e6b5afeddc7d0ca0f7b2fd783ac703d8846c7531c5803181ab0788e46.png&w=4096&q=74",
  },
  {
    index: 30,
    title: "The Jetty",
    description:
      "a lantern-lit timber jetty over calm water to a glass pavilion",
    cardLine: "Lantern-lit timber",
    heightM: 4,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103127_bb602cee-b9e9-4d89-9923-d93125f25a0b.75fd6e7123b61ba4f43dd4548837cf87a5461c4262b8e910d0c0fc5a32b55060.png&w=4096&q=74",
  },
  {
    index: 31,
    title: "Water Pavilion",
    description: "the pavilion's open sliding doors, its lounge inside",
    cardLine: "Glass on the water",
    heightM: 3,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103116_5b7a60c4-e3a1-4f13-82fc-37c5a6da17fd.afd28714cdcf654ce94fcc08e1f121975f0492bdcc64ee5e22f49a1d8c8ed594.png&w=4096&q=74",
  },
  {
    index: 32,
    title: "Pavilion Lounge",
    description:
      "the over-water pavilion lounge: timber ceiling, linen sofas, a square sea window",
    cardLine: "Timber and linen",
    heightM: 3,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103107_57e9046f-b610-4bb7-9c04-b3913e47664c.b7fd69581b6795aa6e08d328111a4aa018e06a529704855abd447603fa5b6a41.png&w=4096&q=74",
  },
  {
    index: 33,
    title: "Sea Window",
    description:
      "the timber-lined sea window close up; through it, open sea and the city on the horizon",
    cardLine: "Open to the horizon",
    heightM: 3,
    url4096:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_103100_88dafdaa-1c9d-4ecd-a103-c126598e53c1.64513799efced4d90c8377d5a497ba892f84b488a6851ee64127e6a07b6501ae.png&w=4096&q=74",
  },
];

export const RING_COUNT = PICTURES.length; // 33

export function wrapIndex(index: number): number {
  return ((index % RING_COUNT) + RING_COUNT) % RING_COUNT;
}

export function getPictureUrl(index: number, size: ImageSize): string {
  const pic = PICTURES[wrapIndex(index)];
  const q = QUALITY_BY_SIZE[size];
  return pic.url4096.replace(/&w=\d+&q=\d+$/, `&w=${size}&q=${q}`);
}

export function getChapterForPicture(zeroBasedIndex: number): AerisChapter {
  const idx = wrapIndex(zeroBasedIndex);
  return (
    CHAPTERS.find((c) => idx >= c.startIndex && idx <= c.endIndex) ?? CHAPTERS[0]
  );
}

export function buildHotelWhatsAppUrl(message: string): string {
  return `https://wa.me/${HOTEL_VILLA_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}
