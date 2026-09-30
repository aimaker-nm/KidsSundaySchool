/**
 * Default props for Remotion Studio: week 1 / ages 5-9, copied from
 * packages/db/migrations/0002_seed_weeks_and_lessons.sql. Real renders load data/week-<n>/<age>.json.
 * The song block is borrowed from the 0-4 lesson so every scene type is previewable in Studio.
 */
import type { LessonVideoProps } from "./types";

export const sampleProps: LessonVideoProps = {
  ageGroup: "5-9",
  week: {
    id: 1,
    title: "Blessed to Be a Blessing",
    theme: "God blesses us so we can bless others",
    bigTruth: "God's blessings flow through us to the world",
  },
  lesson: {
    id: "lesson-w1-age-5-9",
    weekId: 1,
    ageGroup: "5-9",
    memoryVerse: "God loves a cheerful giver.",
    memoryVerseRef: "2 Corinthians 9:7",
    bibleTeaching: [
      "Genesis 12:1-2 — God blessed Abraham so he could be a blessing to others",
      "Luke 6:38 — Give and it will be given to you, pressed down and overflowing",
      "2 Corinthians 9:7 — God loves a cheerful giver, not one who gives reluctantly",
    ],
    keyPoints: [
      "God blesses us so we can bless others",
      "We can be a blessing in many ways — words, actions, sharing",
      "A cheerful heart makes giving feel easy",
    ],
    lifeApplication: "This week I will find one way to be a blessing to someone around me!",
    youtubeUrl: null,
    workbook: {
      activity: "I am a blessing!",
      prompt: "Write or draw 3 ways you can be a blessing to others this week. Which one will you do first?",
      prayerGuide:
        "Dear God, thank you for all the ways you have blessed me. Help me to share those blessings with others cheerfully. In Jesus name, Amen.",
    },
    teachingExtra: {
      introduction: "God blesses us with a purpose — to bless others. A cheerful giver shows God's heart.",
      activityNote: "See activity page.",
      confession: "I will share my blessings with others.",
      closingPrayer: "Lord, help me to give cheerfully and be a blessing this week.",
      thinkAboutIt: "1. How has God blessed you this week?\n2. Who can you be a blessing to?\n3. What makes giving feel good?",
      videoDescription: "Watch the video to discover how we can be a blessing to those around us.",
      song: {
        title: "I Am Blessed",
        lyrics: "I am blessed, yes I am,\nI can share with everyone!\nGod has blessed me, yes He has,\nSo I can bless others too!\n(Clap, clap!)",
        actions: ["Clap your hands.", "Share with a friend.", "Thank God for your blessings."],
      },
    },
  },
};
