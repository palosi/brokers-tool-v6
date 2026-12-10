window.BT = window.BT || {};

// Example boards, written by Claude on 2026-11-29 for Iida to judge the ready-made analyses by: each is the
// kind of case its analysis is imagined to be most useful for. They are imagined, not from interviews.
// Each has six observations, five things that shape them and two that shape those, joined by arrows, so
// that the analysis can be judged on the deeper cards too. A card the analysis has no place for is left
// under the area. The six are tagged Day to day, the five Rules and routines and the two Beliefs and the bigger picture.
// examples.html lists them; index.html?example=<id> shows one in place of the demo board.
BT.examples = {
  "translate": {
    "title": "Translate or negotiate",
    "stage": "influence",
    "board": {
      "version": 1,
      "aspiration": {
        "aim": "I want the people who will use the assistant to shape it, so that it supports care work instead of measuring it.",
        "difference": "That the people who specify a tool do not need to have sat with a client. I think the ones doing the care work know best what it should do.",
        "challenge": "Tools for social services are specified by people who never sit with a client.",
        "why": "I have seen good social workers leave because the systems treated them as data entry.",
        "context": "A city introducing an AI assistant for case notes in social services. I am the service designer between the developers, the social workers, legal and the steering group.",
        "timeframe": "Social workers and developers decide together what the assistant does, and clients notice the difference."
      },
      "analyses": [
        {
          "id": "influence",
          "preset": "translate",
          "layers": [
            "everyday",
            "patterns"
          ],
          "v": {
            "name": "Shared interest",
            "high": "People want the same thing",
            "low": "People want different things"
          },
          "h": {
            "name": "Shared understanding",
            "high": "People understand it the same way",
            "low": "People understand it differently"
          }
        }
      ],
      "items": [
        {
          "id": "s1",
          "kind": "observation",
          "layer": "everyday",
          "text": "Developers say “the user” and mean the social worker. Social workers hear it as the client.",
          "x": -750,
          "y": -700,
          "views": {
            "influence": {
              "x": -576,
              "y": -684
            }
          }
        },
        {
          "id": "s2",
          "kind": "observation",
          "layer": "everyday",
          "text": "Everyone wants shorter queues, and says so in the same words.",
          "x": -450,
          "y": -700,
          "views": {
            "influence": {
              "x": 576,
              "y": -712
            }
          }
        },
        {
          "id": "s3",
          "kind": "observation",
          "layer": "everyday",
          "text": "Management counts success in cases handled. Social workers count it in how a client is doing a year later.",
          "x": -150,
          "y": -700,
          "views": {
            "influence": {
              "x": 614,
              "y": -190
            }
          }
        },
        {
          "id": "s4",
          "kind": "observation",
          "layer": "everyday",
          "text": "“Efficiency” is praise in the steering group and a threat on the floor.",
          "x": 150,
          "y": -700,
          "views": {
            "influence": {
              "x": -614,
              "y": -228
            }
          }
        },
        {
          "id": "s5",
          "kind": "observation",
          "layer": "everyday",
          "text": "Social workers think the developers decide what gets built. The developers think the steering group does.",
          "x": 450,
          "y": -700,
          "views": {
            "influence": {
              "x": -346,
              "y": -532
            }
          }
        },
        {
          "id": "s6",
          "kind": "observation",
          "layer": "everyday",
          "text": "The union wants a say before any tool touches working hours. Management wants to pilot first.",
          "x": 750,
          "y": -700,
          "views": {
            "influence": {
              "x": 346,
              "y": -304
            }
          }
        },
        {
          "id": "d1",
          "kind": "observation",
          "layer": "patterns",
          "text": "Developers and social workers have never sat in the same room.",
          "x": -600,
          "y": -380,
          "views": {
            "influence": {
              "x": -384,
              "y": 285
            }
          }
        },
        {
          "id": "d2",
          "kind": "observation",
          "layer": "patterns",
          "text": "The last system was sold as a time-saver and doubled the paperwork.",
          "x": -300,
          "y": -380,
          "views": {
            "influence": {
              "x": -691,
              "y": -456
            }
          }
        },
        {
          "id": "d3",
          "kind": "observation",
          "layer": "patterns",
          "text": "The city reports to the state in cases handled, so that is what gets funded.",
          "x": 0,
          "y": -380,
          "views": {
            "influence": {
              "x": 768,
              "y": -57
            }
          }
        },
        {
          "id": "d4",
          "kind": "observation",
          "layer": "patterns",
          "text": "Decisions are made in a steering group that neither developers nor social workers attend.",
          "x": 300,
          "y": -380,
          "views": {
            "influence": {
              "x": 154,
              "y": 285
            }
          }
        },
        {
          "id": "d5",
          "kind": "observation",
          "layer": "patterns",
          "text": "Working hours are the one thing the union can still bargain over.",
          "x": 600,
          "y": -380,
          "views": {
            "influence": {
              "x": 192,
              "y": -95
            }
          }
        },
        {
          "id": "p1",
          "kind": "observation",
          "layer": "values",
          "text": "Here, technology arrives from above and the floor adapts.",
          "x": -300,
          "y": -60,
          "views": {
            "influence": {
              "x": 461,
              "y": 38
            }
          }
        },
        {
          "id": "p2",
          "kind": "observation",
          "layer": "values",
          "text": "Here, care is what can be counted.",
          "x": 300,
          "y": -60,
          "views": {
            "influence": {
              "x": -422,
              "y": -19
            }
          }
        }
      ],
      "connections": [
        {
          "id": "c1",
          "from": "d1",
          "to": "s1",
          "arrow": "to"
        },
        {
          "id": "c2",
          "from": "d2",
          "to": "s4",
          "arrow": "to"
        },
        {
          "id": "c3",
          "from": "d3",
          "to": "s3",
          "arrow": "to"
        },
        {
          "id": "c4",
          "from": "d4",
          "to": "s5",
          "arrow": "to"
        },
        {
          "id": "c5",
          "from": "d5",
          "to": "s6",
          "arrow": "to"
        },
        {
          "id": "c6",
          "from": "p1",
          "to": "d2",
          "arrow": "to"
        },
        {
          "id": "c7",
          "from": "p1",
          "to": "d4",
          "arrow": "to"
        },
        {
          "id": "c8",
          "from": "p2",
          "to": "d3",
          "arrow": "to"
        },
        {
          "id": "c9",
          "from": "p2",
          "to": "s3",
          "arrow": "to"
        }
      ]
    }
  },
  "future": {
    "title": "Signs of the future",
    "stage": "influence",
    "board": {
      "version": 1,
      "aspiration": {
        "aim": "I want repair and reuse to be how we make money, not a side project.",
        "difference": "That a good year means more new machines out of the door. I think the machines we have already sold are worth as much as the next ones.",
        "challenge": "We only earn when we sell a new machine.",
        "why": "I do not want to spend my career making things that are built to be thrown away.",
        "context": "A mid-sized machine manufacturer. I lead sustainability, with no budget line of my own.",
        "timeframe": "Customers pay us to keep their machines running for decades."
      },
      "analyses": [
        {
          "id": "influence",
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
          }
        }
      ],
      "items": [
        {
          "id": "s1",
          "kind": "observation",
          "layer": "everyday",
          "text": "Two customers already ask for refurbished units by name.",
          "x": -750,
          "y": -700,
          "views": {
            "influence": {
              "x": 330,
              "y": -690
            }
          }
        },
        {
          "id": "s2",
          "kind": "observation",
          "layer": "everyday",
          "text": "The service team quietly earns more per hour than the factory.",
          "x": -450,
          "y": -700,
          "views": {
            "influence": {
              "x": 150,
              "y": -560
            }
          }
        },
        {
          "id": "s3",
          "kind": "observation",
          "layer": "everyday",
          "text": "Young engineers apply here because of the repair pilot.",
          "x": -150,
          "y": -700,
          "views": {
            "influence": {
              "x": 700,
              "y": -560
            }
          }
        },
        {
          "id": "s4",
          "kind": "observation",
          "layer": "everyday",
          "text": "Our best-selling machine is glued, not screwed.",
          "x": 150,
          "y": -700,
          "views": {
            "influence": {
              "x": 620,
              "y": -270
            }
          }
        },
        {
          "id": "s5",
          "kind": "observation",
          "layer": "everyday",
          "text": "Sales bonuses are counted in new units sold.",
          "x": 450,
          "y": -700,
          "views": {
            "influence": {
              "x": 130,
              "y": -250
            }
          }
        },
        {
          "id": "s6",
          "kind": "observation",
          "layer": "everyday",
          "text": "The CFO’s forecast has no line for service income.",
          "x": 750,
          "y": -700,
          "views": {
            "influence": {
              "x": 450,
              "y": -110
            }
          }
        },
        {
          "id": "d1",
          "kind": "observation",
          "layer": "patterns",
          "text": "Our customers’ own buyers have started asking about lifetime cost.",
          "x": -600,
          "y": -380,
          "views": {
            "influence": {
              "x": 640,
              "y": -710
            }
          }
        },
        {
          "id": "d2",
          "kind": "observation",
          "layer": "patterns",
          "text": "Margins on new machines have fallen five years in a row.",
          "x": -300,
          "y": -380,
          "views": {
            "influence": {
              "x": -550,
              "y": -200
            }
          }
        },
        {
          "id": "d3",
          "kind": "observation",
          "layer": "patterns",
          "text": "Engineers trained in the last ten years were taught to design for repair.",
          "x": 0,
          "y": -380,
          "views": {
            "influence": {
              "x": 380,
              "y": -460
            }
          }
        },
        {
          "id": "d4",
          "kind": "observation",
          "layer": "patterns",
          "text": "Design reviews reward a lower unit cost, and nothing else.",
          "x": 300,
          "y": -380,
          "views": {
            "influence": {
              "x": 780,
              "y": -110
            }
          }
        },
        {
          "id": "d5",
          "kind": "observation",
          "layer": "patterns",
          "text": "The owners judge each year by growth in units shipped.",
          "x": 600,
          "y": -380,
          "views": {
            "influence": {
              "x": -120,
              "y": -110
            }
          }
        },
        {
          "id": "p1",
          "kind": "observation",
          "layer": "values",
          "text": "Here, a good year means more machines out of the door.",
          "x": -300,
          "y": -60,
          "views": {
            "influence": {
              "x": 200,
              "y": 40
            }
          }
        },
        {
          "id": "p2",
          "kind": "observation",
          "layer": "values",
          "text": "Engineers here are proud of machines that last.",
          "x": 300,
          "y": -60,
          "views": {
            "influence": {
              "x": -500,
              "y": -620
            }
          }
        }
      ],
      "connections": [
        {
          "id": "c1",
          "from": "d1",
          "to": "s1",
          "arrow": "to"
        },
        {
          "id": "c2",
          "from": "d2",
          "to": "s2",
          "arrow": "to"
        },
        {
          "id": "c3",
          "from": "d3",
          "to": "s3",
          "arrow": "to"
        },
        {
          "id": "c4",
          "from": "d4",
          "to": "s4",
          "arrow": "to"
        },
        {
          "id": "c5",
          "from": "d5",
          "to": "s5",
          "arrow": "to"
        },
        {
          "id": "c6",
          "from": "d5",
          "to": "s6",
          "arrow": "to"
        },
        {
          "id": "c7",
          "from": "p1",
          "to": "d4",
          "arrow": "to"
        },
        {
          "id": "c8",
          "from": "p1",
          "to": "d5",
          "arrow": "to"
        },
        {
          "id": "c9",
          "from": "p2",
          "to": "d3",
          "arrow": "to"
        },
        {
          "id": "c10",
          "from": "p2",
          "to": "s2",
          "arrow": "to"
        }
      ]
    }
  },
  "unsaid": {
    "title": "Said and unsaid",
    "stage": "influence",
    "board": {
      "version": 1,
      "aspiration": {
        "aim": "I want us to talk about what our credit model does to people before the regulator makes us.",
        "difference": "That the numbers are neutral and only people are biased. I think a model carries the decisions of whoever built it.",
        "challenge": "Fairness is treated as a compliance box, checked after the model is built.",
        "why": "Behind every declined application there is a person who never learns why.",
        "context": "A retail bank. I lead responsible AI and sit between data science, credit, legal and customer service.",
        "timeframe": "Anyone in the bank can question a model in a normal meeting, and it is taken as part of the work."
      },
      "analyses": [
        {
          "id": "influence",
          "preset": "unsaid",
          "v": {
            "name": "Reaction",
            "high": "People are open to it",
            "low": "People get defensive"
          },
          "h": {
            "name": "Said",
            "high": "Talked about openly",
            "low": "Not said aloud"
          }
        }
      ],
      "items": [
        {
          "id": "s1",
          "kind": "observation",
          "layer": "everyday",
          "text": "The word “ethics” sends the conversation straight to legal.",
          "x": -750,
          "y": -700,
          "views": {
            "influence": {
              "x": 538,
              "y": -247
            }
          }
        },
        {
          "id": "s2",
          "kind": "observation",
          "layer": "everyday",
          "text": "Several data scientists have told me privately that the model worries them.",
          "x": -450,
          "y": -700,
          "views": {
            "influence": {
              "x": -499,
              "y": -684
            }
          }
        },
        {
          "id": "s3",
          "kind": "observation",
          "layer": "everyday",
          "text": "Nobody mentions that the pilot branch had twice the complaints.",
          "x": -150,
          "y": -700,
          "views": {
            "influence": {
              "x": -538,
              "y": -190
            }
          }
        },
        {
          "id": "s4",
          "kind": "observation",
          "layer": "everyday",
          "text": "The explainability dashboard is demoed at every town hall.",
          "x": 150,
          "y": -700,
          "views": {
            "influence": {
              "x": 576,
              "y": -703
            }
          }
        },
        {
          "id": "s5",
          "kind": "observation",
          "layer": "everyday",
          "text": "The head of credit says “the model only reflects the data”.",
          "x": 450,
          "y": -700,
          "views": {
            "influence": {
              "x": 269,
              "y": -95
            }
          }
        },
        {
          "id": "s6",
          "kind": "observation",
          "layer": "everyday",
          "text": "Customer service keeps its own list of cases the model got wrong.",
          "x": 750,
          "y": -700,
          "views": {
            "influence": {
              "x": -269,
              "y": -551
            }
          }
        },
        {
          "id": "d1",
          "kind": "observation",
          "layer": "patterns",
          "text": "Legal language is the only safe way to talk about harm here.",
          "x": -600,
          "y": -380,
          "views": {
            "influence": {
              "x": -307,
              "y": -323
            }
          }
        },
        {
          "id": "d2",
          "kind": "observation",
          "layer": "patterns",
          "text": "Raising doubts about a model is read as doubting the colleague who built it.",
          "x": -300,
          "y": -380,
          "views": {
            "influence": {
              "x": -730,
              "y": -57
            }
          }
        },
        {
          "id": "d3",
          "kind": "observation",
          "layer": "patterns",
          "text": "Admitting the model was unfair means admitting past decisions were.",
          "x": 0,
          "y": -380,
          "views": {
            "influence": {
              "x": -384,
              "y": 19
            }
          }
        },
        {
          "id": "d4",
          "kind": "observation",
          "layer": "patterns",
          "text": "Credit has been judged on default rates for twenty years.",
          "x": 300,
          "y": -380,
          "views": {
            "influence": {
              "x": 461,
              "y": -456
            }
          }
        },
        {
          "id": "d5",
          "kind": "observation",
          "layer": "patterns",
          "text": "Customer service hears the stories. Nobody else does.",
          "x": 600,
          "y": -380,
          "views": {
            "influence": {
              "x": -691,
              "y": -475
            }
          }
        },
        {
          "id": "p1",
          "kind": "observation",
          "layer": "values",
          "text": "Here, being certain is what gets you promoted.",
          "x": -300,
          "y": -60,
          "views": {
            "influence": {
              "x": -768,
              "y": -247
            }
          }
        },
        {
          "id": "p2",
          "kind": "observation",
          "layer": "values",
          "text": "“The numbers are neutral. People are biased.”",
          "x": 300,
          "y": -60,
          "views": {
            "influence": {
              "x": 730,
              "y": 0
            }
          }
        }
      ],
      "connections": [
        {
          "id": "c1",
          "from": "d1",
          "to": "s1",
          "arrow": "to"
        },
        {
          "id": "c2",
          "from": "d2",
          "to": "s2",
          "arrow": "to"
        },
        {
          "id": "c3",
          "from": "d3",
          "to": "s3",
          "arrow": "to"
        },
        {
          "id": "c4",
          "from": "d4",
          "to": "s5",
          "arrow": "to"
        },
        {
          "id": "c5",
          "from": "d5",
          "to": "s6",
          "arrow": "to"
        },
        {
          "id": "c6",
          "from": "p1",
          "to": "d2",
          "arrow": "to"
        },
        {
          "id": "c7",
          "from": "p1",
          "to": "d3",
          "arrow": "to"
        },
        {
          "id": "c8",
          "from": "p2",
          "to": "d1",
          "arrow": "to"
        },
        {
          "id": "c9",
          "from": "p2",
          "to": "d4",
          "arrow": "to"
        }
      ]
    }
  }
};
