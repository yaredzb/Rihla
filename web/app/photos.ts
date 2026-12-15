// Licensed photographs from Wikimedia Commons, resized and cropped for the
// app. Each one is credited on the image and in the footer credits list.
export const photos: Record<
  string,
  {
    title: string;
    author: string;
    license: string;
    url: string;
    note?: string;
    focus?: string;
  }
> = {
  forts: {
    title: "Al Jabbana Fort, Liwa",
    author: "Marko",
    license: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Al_Jabbana_Fort.jpg",
  },
  festival: {
    title: "Decorated camel",
    author: "Rifat Yakan",
    license: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Camel_beauty_1.jpg",
    note: "UAE, not the festival itself",
    focus: "82% 40%",
  },
  island: {
    title: "Arabian oryx, Sir Bani Yas",
    author: "Losttraveller",
    license: "CC BY-SA 3.0",
    url: "https://commons.wikimedia.org/wiki/File:Sir_Bani_Yas_-Arabisk_oryx.JPG",
  },
  harbour: {
    title: "Working dhows",
    author: "Lintophilip",
    license: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Dhow_boat_RAK.jpg",
    note: "Ras Al Khaimah, not Mirfa",
  },
  honey: {
    title: "Honey jars",
    author: "Deerpeter",
    license: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Honey_jars.jpg",
    note: "illustrative",
  },
  sadu: {
    title: "Sadu masnad cushion",
    author: "Francesco Bini",
    license: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Qatar,_cuscino_masnad,_in_tessitura_sadu,_xix-xx_secolo_02.jpg",
    note: "Qatar, 19th–20th century",
  },
};
