import type { BookInput } from "./pages";

const at = "2027-01-30T10:00:00Z";

export const SAMPLE: BookInput = {
  issue: {
    honoree: "Ada Okafor",
    occasion: "farewell",
    createdAt: at,
    coverLines: "The girl who made Lagos feel like home.",
    coverPhotoPath: "sample:cover",
    introLetter:
      'Ada,\n\nWhen we heard you were moving to Canada, the group chat went quiet for a full hour. That has never happened.\n\nSo we did the only thing we could think of. We wrote it all down. The Fridays, the jollof, the voice notes you swear were "quick". Every page after this one is from someone who loves you.\n\nTake us with you.',
  },
  sections: [
    { id: "work", name: "The work crew", sort: 0 },
    { id: "church", name: "Church family", sort: 1 },
    { id: "uni", name: "Uni gang", sort: 2 },
  ],
  submissions: [
    {
      id: "s1",
      sectionId: "work",
      name: "Tobi",
      letter: "Ada, you were the first person to learn my name at work. You fed half the office every Friday. Canada isn't ready for you.",
      photoPaths: ["sample:tobi-1", "sample:tobi-2"],
      status: "approved",
      sort: 0,
      createdAt: at,
    },
    {
      id: "s2",
      sectionId: "work",
      name: "Kemi",
      letter:
        "I still have the sticky note you left on my screen during my worst week: \"You are doing better than you think.\" It's on my fridge now. I'm putting one on yours in Toronto, so check the freezer.",
      photoPaths: [],
      status: "approved",
      sort: 1,
      createdAt: at,
    },
    {
      id: "s3",
      sectionId: "church",
      name: "Aunty Bisi",
      letter:
        'My daughter. You came to choir practice once "just to watch" and you stayed six years. You sang alto like you were born for it. You visited Mama Ngozi every Sunday when nobody else remembered. God saw it. We saw it too.\n\nFind a church with a good choir, and tell them Aunty Bisi said they should put you in front.',
      photoPaths: ["sample:bisi-1"],
      status: "approved",
      sort: 2,
      createdAt: at,
    },
    {
      id: "s4",
      sectionId: "uni",
      name: "Ife",
      letter:
        "Room 14, Moremi Hall. You had one kettle and you made it feed six of us through exams. You read my project at 3am and only fell asleep twice.\n\nYou taught me that being kind is a thing you decide every day, not a thing you are. I decided it more because of you.\n\nCall me when it snows. I want to hear you complain.",
      photoPaths: ["sample:ife-1", "sample:ife-2", "sample:ife-3"],
      status: "approved",
      sort: 3,
      createdAt: at,
    },
    {
      id: "s5",
      sectionId: "uni",
      name: "Dayo",
      letter: "Best study partner. Worst at sharing suya. Love you, Ada.",
      photoPaths: ["sample:dayo-1"],
      status: "approved",
      sort: 4,
      createdAt: at,
    },
  ],
};

const SAMPLE_PHOTOS = ["cover", "tobi-1", "tobi-2", "bisi-1", "ife-1", "ife-2", "ife-3", "dayo-1"];

export const SAMPLE_URLS: Record<string, string> = Object.fromEntries(SAMPLE_PHOTOS.map((n) => [`sample:${n}`, `/cover-story/sample/${n}.jpg`]));
