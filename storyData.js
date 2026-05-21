// The Whispering Silhouette: Story Data & Script
const storyData = {
  caseOverview: {
    title: "The Case of the Golden Rose",
    summary: "Julian Sterling, a wealthy tech investor and art collector, was found dead in his private study at Sterling Manor at 11:00 PM on May 20th. The cause of death was determined to be a lethal dose of Digitalis (foxglove extract) mixed into his vintage whiskey. The door was locked from the inside, and the fireplace was burning low. Four people were present in the manor, each with a secret they would kill to keep.",
    victim: {
      name: "Julian Sterling",
      age: 64,
      occupation: "Tech Investor & Art Collector",
      status: "Deceased (Poisoned)"
    }
  },
  suspects: [
    {
      id: "alistair",
      name: "Alistair Vance",
      role: "The Butler",
      bio: "Alistair has served the Sterling family for over fifteen years. He is quiet, meticulously organized, and knows every secret of the house. Recently, however, he has appeared anxious, frequently receiving private calls late at night.",
      motive: "Julian discovered Alistair was stealing and selling family silverware to cover massive gambling debts. Julian was going to fire Alistair and report him to the police the next morning.",
      initialAlibi: "Preparing the guest bedrooms in the west wing for the weekend guests from 9:15 PM until 10:30 PM.",
      portrait: "butler" // CSS fallback class for the styling
    },
    {
      id: "evelyn",
      name: "Evelyn Sterling",
      role: "The Estranged Sister",
      bio: "A bohemian painter who rejected the family business. She and Julian had a furious argument at dinner regarding her lifestyle and her constant requests for money. She is highly emotional and defensive.",
      motive: "Julian was drafting a new will to disinherit Evelyn completely. She stood to lose her monthly allowance and her share of the estate.",
      initialAlibi: "Locked in her garden art studio, painting alone from 9:00 PM until she heard the screams at 11:00 PM.",
      portrait: "sister"
    },
    {
      id: "marcus",
      name: "Marcus Thorne",
      role: "The Business Partner",
      bio: "Julian's brilliant and ruthless venture capitalist partner. Outwardly professional, Marcus has a cold demeanor. He claims he and Julian were on excellent terms, but employees mention a major falling out regarding a recent audit.",
      motive: "Marcus had embezzled over $4 million from their joint fund. Julian had discovered this and was preparing to turn over the full audit papers to the authorities the next morning.",
      initialAlibi: "Sitting in the drawing room, smoking a cigar, and reviewing investment portfolios from 9:30 PM until 10:30 PM.",
      portrait: "partner"
    },
    {
      id: "clara",
      name: "Dr. Clara Finch",
      role: "The Personal Physician",
      bio: "Julian's physician for the past three years. She is professional, clinical, and quiet. She has lately been researching digitalis extract for Julian's mild heart condition.",
      motive: "Clara's younger brother died ten years ago due to severe side effects of a drug manufactured by Julian's firm, a cover-up she only recently uncovered.",
      initialAlibi: "In her guest bedroom, reading a medical journal and resting from 9:45 PM onwards.",
      portrait: "doctor"
    }
  ],
  clues: [
    {
      id: "digitalis_vial",
      name: "Empty Digitalis Vial",
      description: "A small, empty glass vial found discarded in the rose bushes directly beneath the open study window. The label reads: 'Digitalis Purpurea - Property of Dr. C. Finch'. Contains traces of highly concentrated digitalis poison.",
      source: "Found in the rose bushes under the study window."
    },
    {
      id: "security_log",
      name: "Outer Corridor Security Log",
      description: "A digital spreadsheet printout from the mansion's smart lock system. It logs keycard access. Interestingly, it records Marcus Thorne's keycard accessing the East Wing corridor (leading to the study pantry) at 9:22 PM, exiting at 9:29 PM.",
      source: "Retrieved from the manor's central security terminal."
    },
    {
      id: "charred_scrap",
      name: "Charred Paper Scrap",
      description: "A half-burned piece of thick paper recovered from the drawing room fireplace. The remaining visible text reads: '...bezzlement of $4,200,000...' and '...Thorne... criminal indictment...'.",
      source: "Found in the drawing room fireplace hearth."
    },
    {
      id: "whiskey_decanter",
      name: "Poisoned Whiskey Glass",
      description: "The crystal tumbler Julian drank from. Chemical analysis confirms a lethal concentration of digitalis was dissolved in the whiskey. The whiskey decanter itself, however, was clean—meaning the poison was slipped directly into his glass or into the decanter just before serving.",
      source: "Found on Julian Sterling's desk next to his body."
    },
    {
      id: "sister_painting",
      name: "Evelyn's Landscape Painting",
      description: "A canvas Evelyn painted tonight. It depicts the manor gardens under the moonlight. Upon close inspection, the glowing window of Julian's study is visible. In the reflection of the glass, the desk clock reads exactly 10:00 PM, and a shadow of a woman is painted standing in the roses.",
      source: "Found drying in Evelyn's art studio."
    }
  ],
  interrogations: {
    alistair: {
      introduction: "I have nothing to hide. I was performing my duties. Ask what you must.",
      questions: [
        {
          id: "alistair_general",
          text: "What were you doing between 9:15 PM and 10:30 PM?",
          response: "As I stated, I was in the west wing preparing the guest rooms. I was folding linens and ensuring the hearths were set. I did not see or hear anyone during that time.",
          unlocksClue: null
        },
        {
          id: "alistair_silverware",
          text: "Why were you receiving private calls late at night?",
          response: "They... they are private matters. Debt collectors. I made some poor investments, and they have been hounding me. But I would never hurt Mr. Sterling! He was my livelihood.",
          unlocksClue: null
        },
        {
          id: "alistair_confront_evelyn",
          text: "Evelyn checked the guest rooms at 9:45 PM and said they were empty. Where were you?",
          response: "She... she checked? (Alistair pales, adjusting his collar). Fine. I was not there. I was out in the parking lot meeting a representative of the credit company. I was terrified Mr. Sterling would find out. But on my way back, at around 10:30 PM, I walked past the drawing room. The door was ajar, and I saw Marcus Thorne. He was burning a pile of papers in the fireplace! He looked panicked.",
          requiresClue: null,
          requiresConfrontation: true // Enabled after Evelyn's alibi check
        }
      ]
    },
    evelyn: {
      introduction: "This is a nightmare... Julian was stubborn, but he was my brother. Why am I being questioned like a criminal?",
      questions: [
        {
          id: "evelyn_general",
          text: "Tell me about your argument with Julian at dinner.",
          response: "He was threatening to cut off my allowance. He called my art 'frivolous nonsense' and said he was drafting a new will. We shouted, yes. I left dinner early. But I didn't poison him!",
          unlocksClue: null
        },
        {
          id: "evelyn_studio",
          text: "You claim you were in your studio all night. Did you leave at any point?",
          response: "No. I was focused entirely on my canvas. The garden studio is quite detached, and I heard nothing until the screams.",
          unlocksClue: null
        },
        {
          id: "evelyn_confront_painting",
          text: "[Confront with Painting] Your painting shows the study window at 10:00 PM with your own silhouette in the roses. Explain this.",
          response: "(Evelyn gasps, her eyes filling with tears). Alright! I lied. I went to the window at 10:00 PM to beg him one last time. But the window was shut, and he ignored me. I saw him drink from his glass and write in his journal. I stood there crying. But... but as I was leaving at 10:15 PM, I saw Marcus Thorne sneaking through the gardens. He was creeping towards the study window. I was scared he would see me, so I hid in the hedge. He reached into the window, grabbed some folders from Julian's desk, and dropped something small in the roses before running off!",
          requiresClue: "sister_painting",
          requiresConfrontation: true
        }
      ]
    },
    marcus: {
      introduction: "Let's make this quick. I am a busy man, and Julian's death is a severe blow to our upcoming venture capital launch.",
      questions: [
        {
          id: "marcus_general",
          text: "What was the nature of your business relationship with Julian?",
          response: "We were partners. We had disagreements, sure, but nothing out of the ordinary for venture capital. He handled the funding, I handled the acquisitions.",
          unlocksClue: null
        },
        {
          id: "marcus_cigar",
          text: "You were in the drawing room all evening. Did you leave at any point?",
          response: "Not at all. I poured myself a scotch, lit a Cohiba, and reviewed portfolios. I didn't step foot outside the drawing room.",
          unlocksClue: null
        },
        {
          id: "marcus_confront_scrap",
          text: "[Confront with Charred Scrap] We found embezzlement documents with your name on them in the fireplace.",
          response: "That's... that is preposterous! Anyone could have thrown scraps in there. Julian had many enemies. You have no proof those belonged to me or that I burned them.",
          requiresClue: "charred_scrap",
          requiresConfrontation: true
        },
        {
          id: "marcus_confront_log",
          text: "[Confront with Security Log] Your keycard accessed the study pantry corridor at 9:22 PM. Why?",
          response: "(Marcus frowns, his posture stiffening). I... I went to look for Julian to discuss a file. He wasn't in the pantry, so I returned to the drawing room. It means nothing.",
          requiresClue: "security_log",
          requiresConfrontation: true
        }
      ]
    },
    clara: {
      introduction: "As a doctor, I deal with death, but this... digitalis is a substance I prescribe. This is highly troubling.",
      questions: [
        {
          id: "clara_general",
          text: "What were you treating Julian for?",
          response: "A mild cardiac arrhythmia. I prescribed low-dose digitalis tablets. I had a bottle of liquid extract in my bag for compound testing. It was concentrated, yes.",
          unlocksClue: null
        },
        {
          id: "clara_brother",
          text: "Is it true your brother died from a drug manufactured by Julian's firm?",
          response: "How did you... (Clara pauses, breathing slowly). Yes. Ten years ago. Julian's firm rushed a beta-blocker to market that was unsafe. My brother paid the price. I wanted justice, yes. But I wanted it through the courts, not murder.",
          unlocksClue: null
        },
        {
          id: "clara_confront_vial",
          text: "[Confront with Vial] Your digitalis vial was found in the rose bushes under the study window.",
          response: "I told the officer—someone stole that vial! I left my medical bag in the main hallway near the cloakroom during dinner at 8:00 PM. Anyone could have opened it. I didn't notice it was missing until I went to check my equipment at 10:45 PM. I was framed.",
          requiresClue: "digitalis_vial",
          requiresConfrontation: true
        }
      ]
    }
  },
  solution: {
    killerId: "marcus",
    requiredEvidenceIds: ["security_log", "charred_scrap", "digitalis_vial"],
    explanation: "Marcus Thorne poisoned Julian's whiskey glass at 9:25 PM, using digitalis he stole from Dr. Finch's medical bag during dinner. Knowing Julian's routine, Marcus waited until 10:15 PM, then slipped through the garden window to steal the audit documents that proved his embezzlement. He burned the documents in the drawing room fireplace at 10:30 PM, leaving a burning cigar as a false alibi at 10:00 PM, and discarded Dr. Finch's vial in the rose bushes to frame her.",
    secretMessage: {
      header: "For My Favorite Detective ❤️",
      body: "You solved the case! Just like you solved the mystery of how to steal my heart. Even though we are sooo far apart, you are always the closest person to me. I just made this cuz Sachin sir wasn't here hehe but it was inspired by the gardener riddle you asked me before. I could've worked more on it but this is just a simple draft and maybe i can make more small games like these for you! I love you baby!"
    }
  }
};

// Export to window if running in browser
if (typeof window !== "undefined") {
  window.storyData = storyData;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = storyData;
}
