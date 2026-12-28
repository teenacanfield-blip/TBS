/* Studio content: the words about the studio, the games still being made,
 * and the news.
 *
 * The site editor (editor.html) writes this file for you, so there is no need
 * to edit it by hand. If you do, keep it valid JSON inside each `= ... ;`.
 * Saved by the editor: 2026-12-24
 */

const STUDIO = {
  "name": "Thirsty Bear Studios",
  "tagline": "Small studio. Big lanterns.",
  "about": [
    "We are a tiny independent studio making pixel-art games. Some of them you can play right here, in your browser, for free.",
    "Our first big game, Last of the Fallen, is coming to Steam on PC on March 26, 2027. Watch the trailer above, play the free demo of its first dungeon, and keep an eye on this page for more."
  ],
  "featured": "last-of-the-fallen"
};

const UPCOMING = [
  {
    "id": "last-of-the-fallen",
    "title": "Last of the Fallen",
    "tagline": "Coming to Steam on PC on March 26, 2027",
    "status": "March 26, 2027",
    "blurb": "The villages are going dark one lamp at a time. You are the last lamplighter left, and whatever is snuffing them out lives at the bottom of twenty dungeons.",
    "accent": "#ffb347",
    "accentDark": "#2a1804",
    "motif": "lantern",
    "image": "",
    "trailer": "trailers/last-of-the-fallen.mp4",
    "poster": "trailers/last-of-the-fallen.jpg",
    "demo": "last-of-the-fallen-demo/",
    "chips": [
      "Free demo",
      "Steam",
      "PC",
      "March 26, 2027"
    ]
  },
  {
    "id": "next-project",
    "title": "Next Project",
    "tagline": "Something new is brewing",
    "status": "In the works",
    "blurb": "We are already working on what comes after Last of the Fallen. We will tell you all about it here when it is ready to be seen.",
    "accent": "#7ce6ff",
    "accentDark": "#06222b",
    "motif": "mystery",
    "image": ""
  }
];

const NEWS = [
  {
    "id": "last-of-the-fallen-is-coming-to-steam",
    "title": "Last of the Fallen is coming to Steam",
    "date": "2026-12-24",
    "tag": "Announcement",
    "game": "last-of-the-fallen",
    "cover": "",
    "summary": "Our dark, lantern-lit adventure comes to Steam on PC on March 26, 2027. Here is the first trailer.",
    "body": "The lamps are going out, and you are the last lamplighter left.\n\n**Last of the Fallen** is coming to **Steam on PC on March 26, 2027.** Watch the first trailer on the [home page](#/home).\n\n## What is in it\n\n- Twenty dungeons, each one starting under the open sky and sinking down into caves and crypts\n- Ghost familiars that follow you and fight at your side\n- A village to come home to between descents, with shops, quests and a skill tree\n- Two players on one screen, with keyboard or controllers\n\n## Thank you\n\nWe have put a lot of late nights into every room, every monster and every secret in this one. Thank you for following along, and for carrying the light this far.\n\nKeep an eye on this page. We will share more before launch day."
  }
];
