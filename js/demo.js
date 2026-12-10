window.BT = window.BT || {};

// The board shown by the Demo button. Written by tools/serve.py from a board made in the tool
// (open http://localhost:8123/capture-demo in the same browser to replace it).
BT.demoBoard = {
  "version": 1,
  "aspiration": {
    "aim": "I want us to stay in charge of how we work, by choosing our technology knowingly.",
    "difference": "That you buy from the biggest supplier and stop worrying. I think what we depend on is a choice, and we should make it knowingly.",
    "challenge": "That we depend on a few big technology providers and nobody here is planning for it.",
    "why": "I value being able to decide for ourselves. When the whole company froze last week, all we could do was wait.",
    "context": "A mid-sized company where I lead a small team. Technology decisions sit with the CTO and the C-suite, so I work through conversations, not authority.",
    "timeframe": "People here choose their tools knowingly, and no single provider can bring our work to a stop."
  },
  "carry": {
    "seen": "This is less about technology than about who gets to open the conversation. The outside world is already having it; inside, a few people keep it closed.",
    "say": "The CTO. Not that we should leave our supplier, but that last week showed what it costs to have no plan, and that my team could try an alternative first."
  },
  "analyses": [
    {
      "id": "an3",
      "preset": "future",
      "v": {
        "name": "Future or past",
        "high": "Part of the future you imagine",
        "low": "Part of what you want to leave behind"
      },
      "h": {
        "name": "Direction",
        "high": "Growing",
        "low": "Fading"
      },
      "layers": [
        "everyday",
        "patterns",
        "values"
      ],
      "takeaway": "The conversation outside the company is ahead of us, and the old guard is on its way out. What still holds is a few people at the top, not the whole company."
    },
    {
      "id": "an2",
      "v": {
        "name": "Importance",
        "high": "Matters a lot",
        "low": "Matters little"
      },
      "h": {
        "name": "Ease of change",
        "high": "Easy to shift",
        "low": "Hard to shift"
      },
      "layers": [
        "everyday",
        "patterns"
      ],
      "takeaway": "Almost everything that matters is hard to shift alone. The one easy place to start is the tools my own team uses."
    }
  ],
  "items": [
    {
      "id": "i1",
      "kind": "observation",
      "layer": "everyday",
      "text": "The C-suite is very reluctant when I try to start conversations on this topic",
      "x": 170,
      "y": -420,
      "hinders": "I can't get this onto any agenda, so I end up raising it in corridors, where nothing gets decided.",
      "helps": "Their reluctance has a pattern: they change the subject when cost comes up, not when risk does. That tells me which conversation to start with.",
      "types": [
        "People"
      ],
      "views": {
        "an2": {
          "x": -200,
          "y": -640
        },
        "an3": {
          "x": 330,
          "y": -230
        }
      }
    },
    {
      "id": "i3",
      "kind": "observation",
      "layer": "values",
      "text": "Digital sovereignty is widely discussed as a national security factor. Our C-suite is aware of this conversation.",
      "x": 170,
      "y": -760,
      "hinders": "Because they know it as a security debate between states, they hear it as someone else's problem and wait for the government to act.",
      "helps": "I don't have to introduce the idea. They already use the word, so I can ask what it would mean for us.",
      "types": [
        "Wider trends"
      ],
      "views": {
        "an2": {
          "x": 450,
          "y": -230
        },
        "an3": {
          "x": 330,
          "y": -690
        }
      }
    },
    {
      "id": "i4",
      "kind": "observation",
      "layer": "everyday",
      "text": "We are extremely dependent on Microsoft. Just last week our whole company froze when it was down, costing us millions",
      "x": -440,
      "y": -300,
      "hinders": "Everything we do runs on it, so any alternative I suggest looks like a risk to daily work, and nobody has the patience to try one.",
      "helps": "The same dependence is why last week hurt so much. People who never cared felt it themselves, so I no longer have to explain why this matters.",
      "types": [
        "Technology",
        "Money"
      ],
      "views": {
        "an2": {
          "x": -520,
          "y": -720
        },
        "an3": {
          "x": 800,
          "y": -120
        }
      }
    },
    {
      "id": "i2",
      "kind": "observation",
      "layer": "patterns",
      "text": "Our company is bad at changing the way we work",
      "x": -720,
      "y": -300,
      "hinders": "Even small changes to how we work take years here, and this one touches every team.",
      "types": [
        "Culture"
      ],
      "helps": "People are tired of big change programmes, so a plan that starts small and asks little of them has a better chance than a loud one.",
      "views": {
        "an2": {
          "x": -240,
          "y": -190
        },
        "an3": {
          "x": 620,
          "y": 110
        }
      }
    },
    {
      "id": "i5",
      "kind": "observation",
      "layer": "everyday",
      "text": "Especially Jari sets the tone for the conversations, and is extremely dismissive",
      "x": 470,
      "y": -330,
      "w": 162,
      "hinders": "When Jari waves it away, the others in the room stop asking questions, even those who have told me privately that they are worried.",
      "helps": "Because one person sets the tone, I know whose view I need to understand. I don't have to convince the whole room.",
      "types": [
        "People",
        "Culture"
      ],
      "views": {
        "an2": {
          "x": -400,
          "y": -400
        },
        "an3": {
          "x": 560,
          "y": -60
        }
      }
    },
    {
      "id": "i8",
      "kind": "observation",
      "layer": "everyday",
      "text": "I have some power over which tools my team uses",
      "x": -440,
      "y": 40,
      "hinders": "It only reaches my own team. What we choose doesn't change what the rest of the company is tied to, and it can make us look like the odd ones out.",
      "helps": "I don't need anyone's permission to try an alternative, so I can show what it is like in daily use instead of arguing in theory.",
      "types": [
        "Technology"
      ],
      "views": {
        "an2": {
          "x": 560,
          "y": -600
        },
        "an3": {
          "x": 720,
          "y": -540
        }
      }
    },
    {
      "id": "i10",
      "kind": "observation",
      "layer": "values",
      "text": "The old guard at the company had different values than the new employees. They are now a minority, but still hold a lot of power. Jari is one of them",
      "x": 770,
      "y": -330,
      "w": 244,
      "hinders": "The people who decide grew up with the idea that you buy from the biggest supplier and stop worrying. To them my question sounds like distrust of a choice they made.",
      "helps": "Most of my colleagues don't share that history. When I talk with them, I'm not arguing against anyone's past decisions.",
      "types": [
        "Culture",
        "People"
      ],
      "views": {
        "an2": {
          "x": -560,
          "y": -110
        },
        "an3": {
          "x": -520,
          "y": -130
        }
      }
    },
    {
      "id": "i9",
      "kind": "observation",
      "layer": "patterns",
      "text": "CTO holds a lot of power in deciding what technology to use",
      "x": 470,
      "y": -700,
      "hinders": "Everything goes through her. If she isn't interested, there is no other door for me to knock on.",
      "helps": "It also means there is one conversation that matters most, and I know who it is with.",
      "types": [
        "Structures"
      ],
      "views": {
        "an2": {
          "x": -680,
          "y": -540
        },
        "an3": {
          "x": 30,
          "y": -240
        }
      }
    },
    {
      "id": "i11",
      "kind": "note",
      "text": "I'm not sure how reluctant the CTO herself is",
      "x": 690,
      "y": -740,
      "w": 140,
      "views": {
        "an2": {
          "x": -900,
          "y": -610
        }
      }
    },
    {
      "id": "i12",
      "kind": "observation",
      "layer": "everyday",
      "text": "CTO and Jari play padel every week. That might affect things",
      "x": 660,
      "y": -560,
      "views": {
        "an2": {
          "x": -900,
          "y": -470
        },
        "an3": {
          "x": -10,
          "y": 60
        }
      }
    },
    {
      "id": "i15",
      "kind": "observation",
      "layer": "everyday",
      "text": "There is no strategy in place for digital sovereignty",
      "x": -140,
      "y": -440,
      "w": 191,
      "hinders": "Nobody is responsible for this, so my questions land on no one's desk.",
      "helps": "Nothing has been decided yet, so I'm not arguing against an existing plan. Whoever writes the first page sets the direction.",
      "types": [
        "Structures"
      ],
      "views": {
        "an2": {
          "x": 330,
          "y": -740
        },
        "an3": {
          "x": 250,
          "y": 90
        }
      }
    }
  ],
  "connections": [
    {
      "id": "c1",
      "from": "i3",
      "to": "i1"
    },
    {
      "id": "c3",
      "from": "i2",
      "to": "i4",
      "arrow": "to"
    },
    {
      "id": "c6",
      "from": "i5",
      "to": "i1",
      "arrow": "to"
    },
    {
      "id": "c9",
      "from": "i8",
      "to": "i4"
    },
    {
      "id": "c11",
      "from": "i10",
      "to": "i5",
      "arrow": "to"
    },
    {
      "id": "c10",
      "from": "i9",
      "to": "i1"
    },
    {
      "id": "c2",
      "from": "i5",
      "to": "i9"
    },
    {
      "id": "n1",
      "from": "i11",
      "to": "i9"
    },
    {
      "id": "n2",
      "from": "i12",
      "to": "i9"
    }
  ]
};
