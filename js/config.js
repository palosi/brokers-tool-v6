window.BT = window.BT || {};

// Everything a non-programmer may want to change between test rounds lives here.
BT.config = {
  // Sizes in board units. The middle of the board is (0, 0).
  // How far from the middle a new observation is placed. It can be dragged anywhere afterwards.
  NEW_FACTOR_R: 260,
  // How far around the middle the map shows at least when it is fitted to the window, sideways and up and
  // down: just the room where new observations are placed, so that a board with few cards opens at a size
  // that can be read. (Until 2026-12-01 it was 800 each way, from when the aim was a circle in the middle
  // with rings around it; a board with two cards then opened with cards a third of their size.)
  VIEW_HALF_WIDTH: 480,
  VIEW_HALF_HEIGHT: 340,
  // The width of a new card, and how narrow and how wide a card can be made by dragging its corner.
  ITEM_WIDTH: 200,
  ITEM_MIN_WIDTH: 140,
  ITEM_MAX_WIDTH: 400,

  // What is mapped around the aim. There is one kind for now: an observation, which is then explored
  // for what about it holds the broker back and what about it helps.
  FACTOR_KINDS: [
    { id: 'observation', label: 'Observation' }
  ],

  // Whether the toolbar shows + Action. Hidden for now, to keep testing on aims and observations; actions
  // already on a board still show and can be opened and deleted. Set to true to bring the button back.
  ACTION_BUTTON: false,
  // The Save button in the toolbar and the small menu it opens (Iida, 2026-12-01: one button that offers
  // the file, said to be editable when it is opened again, and the PDF, said not to be). The two names are
  // the same as on the last step's page (CARRY). The lines under them are Claude's first version. The PDF
  // leaves out the Observe map, so its line must not promise everything.
  SAVE_MENU: {
    button: 'Save',
    options: [
      { id: 'file', title: 'Save as editable file', text: 'Open it here later with Open file and carry on working.' },
      { id: 'pdf', title: 'Save as PDF', text: 'Your reflections and analyses, to read, print or share. It cannot be edited.' }
    ]
  },
  // Whether the toolbar shows Export, Open board file and New board. Hidden for now.
  FILE_BUTTONS: false,
  // The button that starts the walkthrough of the demo board (js/demo.js) and, pressed again, goes back to
  // the broker's own board.
  // The small tag after the name of the tool, and what it says when the pointer is on it (Iida, 2026-11-30:
  // the tool should say that it is in beta). The words under `info` are Claude's first version. Leave
  // `label` empty ('') to show no tag.
  // `version` and `notice`: the window shown the first time the tool is opened in a browser, and once more
  // when the version number changes (Iida, 2026-12-01: a pop-up saying that this is a beta, which version,
  // and the important parts of what she writes to testers, in English). It opens again from the Beta tag.
  // The number follows the numbered addresses of the earlier versions (v1 to v4): raise it when the
  // version at the main address moves to the next one. The wording is Claude's, after Iida's Finnish text.
  BETA: {
    version: '6',
    notice: {
      label: 'Beta, version',
      title: 'This tool is still in beta',
      // One paragraph each: `lead` is set in bold, `text` follows it (Iida, 2026-12-01: formatting that
      // makes it quick to scan; bullets were tried and she found paragraphs easier to read).
      text: [
        { lead: 'Expect bugs and oddities.', text: 'The tool is still being tested and will change.' },
        { lead: 'Your work stays in your browser.', text: 'Nothing you write can be seen by me or anyone else. If you clear your browser\'s data, your work is lost for good.' },
        { lead: 'To keep it, press Save in the top bar.', text: 'Download an editable file, which you can open here again with Open file, or a PDF.' },
        { lead: 'New versions are on the way.', text: 'A file saved in this version will open in the later ones.' }
      ],
      ok: 'Start'
    },
    label: 'Beta',
    info: 'This tool is still being tested and will change. Some things may not work as expected. Save a file of any work you want to keep.'
  },
  // What it says. It switches between the example board and the broker's own work, and the line in the strip
  // under the example says so by this name (Iida, 2026-11-30). It was "Demo" at first, and for an hour
  // "Take the tour" / "Close the example", when it opened the tour's window.
  DEMO_BUTTON: 'Example',
  DEMO_BUTTON_ON: 'Example',
  // Whether the tour is offered. Switched off for now (Iida, 2026-12-01): everything about it is kept, to come
  // back to. While it is off, the window on a first visit does not open and there is no black strip under
  // the example; the Example button still shows the example board, and pressed again goes back. Set to true to bring the tour
  // back, or add ?tour to the address of the page to see it without changing this.
  TOUR_ON: false,
  // The tour, for someone who has not used the tool before (js/tour.js). It is shown on the demo board.
  //   `welcome`: the window it opens with, shown by itself the first time the tool is opened in a browser,
  //     and never again. Afterwards the tour is taken from the strip under the example. `title` says what the tool is; `steps` has one
  //     line for each of the four steps (their numbers and names come from the steps themselves).
  //   `stops`: the screens, in order, shown with a black strip along the bottom. Each has its caption
  //     (`text`: plain sentences that fit on three lines of the strip, about 75 words at most (four lines of the strip); most are
  //     shorter. The first two captions are in Iida's own words) and
  //     what the tool shows meanwhile:
  //       `step`   reflect, map, influence or carry;
  //       `title`  the small heading over the caption, if it is not to be the name of the step;
  //       `spot`   the part of the page the caption points at: it gets a frame, and the rest is washed out;
  //       `also`   other parts the caption speaks of, which stay clear too, without a frame;
  //                (both name a part by a CSS selector, 'cards' for all the cards, 'board' for everything the
  //                board shows, or 'item:<id>' for one card);
  //       `pad`    the room around `spot`, in pixels (12 if left out);
  //       `open`   a card shown in the side panel;
  //       `look`   the part of the board to show up close: its middle, in board units, and the zoom (1 is full size);
  //       `scroll` on a page of questions: 'bottom' to show its foot, or a CSS selector to bring that part
  //                to the top of the page;
  //       `items`  only these cards of the demo board (all of them if left out).
  //   `last`: the name of Next on the last screen: it leaves the demo board open to try things in. Beside it
  //     the way out (`leave`, or `leaveBack` for someone who already has a board) is the filled button.
  //   `after`: shown in the strip while the demo board is open after the screens.
  // Wording after two rounds of readers who knew nothing of the tool (2026-11-30): see the design note.
  TOUR: {
    welcome: {
      // From the first Reflect question and the design intention (looking beneath the surface, putting it
      // into words for others). "A tool for thinking through a change you want to make where you work."
      // until 2026-11-30: Iida wanted the themes of Reflect and of the project's notes, not a generic line.
      title: 'You question something the people around you take for granted. With this tool, you can make sense of what is going on.',
      lead: '',
      steps: [
        { step: 'reflect', text: 'What you are aiming for, and why.' },
        { step: 'map', text: 'What is going on around your aim.' },
        { step: 'influence', text: 'What your observations tell you.' },
        // "What to say, and to whom." until 2026-11-30; Iida wanted it changed, and this is Claude's suggestion,
        // after the step's own first question.
        { step: 'carry', text: 'What you see now that you did not see before.' }
      ],
      offer: 'A two-minute tour shows each step with an example.',
      // Iida, 2026-11-30: people should know that the tool runs in their own browser and nobody sees what they type.
      note: 'Everything stays in your browser. Nothing you type is sent anywhere or seen by anyone.',
      yes: 'Take the tour', no: 'Start without the tour'
    },
    stops: [
      { step: 'reflect', title: 'The four steps', spot: '#view-switch', pad: 0,
        text: 'Actions you can take are divided into four steps on the left. Click a step to go to it. You can come back to any of them.' },
      { step: 'reflect', scroll: 'bottom', spot: '.editor.aim.page .aim-main', pad: 20, also: ['.editor.aim.page .aim-help', '#aim-title'],
        text: 'First, Reflect asks you to think about a change you want to make in the world. The last question has you writing down your aim in one sentence; it stays at the top throughout. The answers you see written down now are a fictional example.' },
      { step: 'map', look: { x: 240, y: -535, k: 0.58 }, spot: '#add-factor', also: ['cards'],
        text: 'In the second step, you map observations around your aim. Each observation is its own card: add one with + Observation, or double-click empty space on the canvas.' },
      { step: 'map', open: 'i5', look: { x: 240, y: -535, k: 0.58 }, spot: '.editor.side .side-body', pad: 0, also: ['item:i5'],
        text: 'Clicking a card opens a side panel for writing and editing your observations. For each observation, you choose a level of observation it relates to. Writing down both practical and deep observations helps you navigate between explorative and actionable thinking.' },
      { step: 'map', open: 'i5', look: { x: 240, y: -535, k: 0.58 }, spot: '.editor.side .ask', pad: 0, also: ['cards'],
        text: 'Observations are often linked to each other, and arrows show what shapes what. You can add a linked observation with these two buttons, or drag the arrow on a card\'s edge to connect it to another card afterwards.' },
      { step: 'influence', spot: '#analysis-tabs', also: ['.editor.analysis .lead', 'board'],
        text: 'The next step takes your observations a step further, as it helps you analyze them with different frameworks. Choose one or more of the pre-existing frameworks, or build your own matrix.' },
      { step: 'influence', spot: 'board', pad: 0, also: ['.editor.analysis .ask'],
        text: 'Drag each card to where it belongs between the axes. You can add more observations as you work. Write down your takeaways as they emerge in the text field on the right.' },
      { step: 'carry', scroll: '.editor.aim.page .aim-help', spot: '.editor.aim.page .aim-help', pad: 16, also: ['.editor.aim.page .endings'],
        text: 'The last step invites you to look back on this exercise as a whole, and articulate your learnings. You can save your analysis and reflections as a PDF or a JSON file, depending on whether you want to share them with others or return to editing them.' },
      // Iida, 2026-11-30: the tour should cover saving and continuing, and that nothing leaves the browser.
      { step: 'carry', title: 'Saving and continuing', scroll: '.editor.aim.page .aim-help', spot: '#save-file, #open-file',
        text: 'Your work is saved in this browser as you go, and nowhere else. To save it securely, download a copy of the file to your computer with \'Save\'. You can continue editing it later by pressing \'Open file\' and choosing your saved file from your computer. Keep in mind that this tool is in beta development, so if you make something you can\'t bear losing, a PDF or a screenshot is still the safest bet.' }
    ],
    back: 'Back', next: 'Next', last: 'Explore the example',
    // Iida's words. It names the button in the toolbar (DEMO_BUTTON).
    after: 'You can still explore this fictional example, or start your own session. You can always toggle between the example and your own work by pressing the Example button in the top right corner.',
    // The link in that strip that starts the tour: before it has been gone through once, and after (Iida).
    replay: 'Take the tour', replayAgain: 'Restart the tour',
    // The way out, there from the first screen on: to an empty board, or back to the board the broker already has.
    // "New session" is Iida's (2026-11-30); it is shown only to someone whose own board is empty, so it never
    // reads as starting over on work they have.
    leave: 'New session', leaveBack: 'Return to your work'
  },

  // The kind a new factor has until the broker chooses another.
  DEFAULT_FACTOR_KIND: 'observation',

  // The questions in the observation editor.
  FACTOR_EDITOR: {
    // Iida's wording since 2026-12-11; until then 'What have you observed?'.
    descriptionQuestion: 'What is taking place around your aim?',
    // The two sides of an observation. Not asked since 2026-11-29 (`sides: false`): how an observation stands
    // to the aim is a question for Analyze, and the interviewee of 26 November could not answer them for a
    // concrete observation. Answers in saved boards are kept. Set `sides` to true to ask them again.
    sides: false,
    hindersQuestion: 'Why is this holding you back from your aim?',
    helpsQuestion: 'Why is this helping you reach your aim?',
    // "Relates to", not "is": the interviewee of 26 November preferred being asked what an observation relates
    // to over what it is.
    layerQuestion: 'What does this relate to?',
    closeLabel: 'Close',
    deleteLabel: 'Delete',
    // The last part of an observation's panel: one more question about this observation, and two answers
    // that each add a new observation to the board. What follows lands above this one and is shown with an
    // arrow pointing up; a reason lands below it and is shown with an arrow pointing down. It is the same
    // in the depth view: what lies behind something is under it.
    askHeading: 'What else do you see from here?',
    whyButton: 'Something that shapes it',
    nextButton: 'Something it shapes',
    // In the third stage it asks about acting. The answer adds an action to the action area above,
    // connected to this observation.
    actHeading: 'What can you do about this?',
    actButton: 'An action that responds to it'
  },

  // Three questions about influence that an observation's panel asked in the second and third stage for a
  // short while on 2026-11-26. They are not shown any more: an observation has the same panel in every
  // stage. They are kept here because boards saved then may hold answers under these ids.
  INFLUENCE_QUESTIONS: [
    { id: 'mine', text: 'What about this can you change yourself?' },
    { id: 'others', text: 'Who else has a say in it?' },
    { id: 'takes', text: 'What would it take to change it?' }
  ],

  // The name of the aim in the panel, and the questions about an action.
  AIM_TITLE: 'Aim',
  // Shown at the top of the aim editor, above the questions. The questions are numbered in the editor:
  // the helping questions first (1 to 4) and the aim question last (5). Leave it empty ('') to show nothing.
  AIM_INTRO: 'Questions 1 to 4 are for reflection. Question 5 is your aim, and only it is shown on the board.',
  // Shown in place of the aim, as the heading of the page, until an aim is written.
  AIM_EMPTY: 'What do you want to change, and why?',
  ACTION_EDITOR: {
    title: 'Action',
    descriptionQuestion: 'What will you do?',
    // Asked in the stage with the action area. Most of what brokers do is done with or through other people.
    whoQuestion: 'Who do you need for it?',
    horizonQuestion: 'How long will it take?'
  },

  // What an observation can relate to: nine types under three themes, given by Iida on 2026-12-11 (names
  // hers). The broker chooses one, or none. Each theme has one colour and its types three strengths of it
  // (--layer-1 to --layer-9 in styles.css, in this order). Until then there were three: Day to day
  // ('everyday'), Rules and routines ('patterns'), Beliefs and the bigger picture ('values').
  LAYER_THEMES: [
    { id: 'people', name: 'People' },
    { id: 'circumstances', name: 'Circumstances' },
    { id: 'bigpicture', name: 'Big picture' }
  ],
  LAYERS: [
    // The explanations, shown right under a type's row while the pointer or the keyboard is on it, are Claude's (2026-12-11).
    { id: 'values', theme: 'people', name: 'Values', description: 'What people hold important' },
    { id: 'habits', theme: 'people', name: 'Habits', description: 'What people usually do, without deciding it each time' },
    { id: 'beliefs', theme: 'people', name: 'Beliefs', description: 'What people take to be true' },
    { id: 'rules', theme: 'circumstances', name: 'Rules', description: 'Laws, contracts, policies and who decides' },
    { id: 'events', theme: 'circumstances', name: 'Events', description: 'Something that happened at a certain time' },
    { id: 'everyday', theme: 'circumstances', name: 'Day to day', description: 'The ordinary conditions people work in: time, money, tools, places' },
    { id: 'trends', theme: 'bigpicture', name: 'Trends', description: 'A direction things are moving in, in society at large' },
    { id: 'imaginaries', theme: 'bigpicture', name: 'Imaginaries', description: 'Shared pictures of what the future could or should be' },
    { id: 'paradigms', theme: 'bigpicture', name: 'Paradigms', description: 'A basic way of thinking that a field or a society takes for granted' }
  ],
  // After the nine: Other, a fourth name with a line under it where the broker writes their own (kept with
  // the observation as `relates`). The words on the empty line are Claude's.
  LAYER_OTHER: { id: 'other', name: 'Other', placeholder: 'Write your own' },
  // The colours the broker can give their own answer (asked for by Iida, 2026-12-11: five colours, five
  // shades each): one list per colour, from pale to strong. The first three are the themes' colours, in the
  // themes' order, so that an own answer can be made to look like one more type of a theme (Iida, same day);
  // each holds its theme's three strengths and two between them. The last two, for anything else, are
  // Claude's choice. An observation keeps its choice as `tint`, counted from 1 along these lists (1 to 5 the
  // first colour, 6 to 10 the second, and so on).
  OWN_COLOURS: [
    { name: 'Rose', shades: ['#fbe9ef', '#f6d2de', '#f2bccd', '#eba5bc', '#e58fab'] },
    { name: 'Yellow', shades: ['#fdf6d8', '#f9ebb3', '#f5e08f', '#eed26b', '#e8c547'] },
    { name: 'Blue', shades: ['#e9f1fb', '#d2e3f6', '#bcd5f2', '#a3c4ed', '#8ab4e8'] },
    { name: 'Green', shades: ['#eef8f0', '#d3ecd9', '#b5dfc0', '#97d1a8', '#78c28f'] },
    { name: 'Purple', shades: ['#f3effb', '#e0d6f4', '#cdbded', '#b9a4e5', '#a58bdc'] }
  ],
  // Ids from before 2026-12-11 that a saved board may hold, and what they are read as. The old 'values'
  // (Beliefs and the bigger picture) is read as Values, since it has the same id.
  LAYER_OLD: { patterns: 'rules' },
  // Whether an analysis can be set to take in only some of them ("Filter included observations" in its
  // panel). Off since 2026-12-11: it was made for three layers, and with it off every observation is in
  // every analysis. The `layers` of the ready-made analyses below still name the old three.
  LAYER_FILTER: false,

  // The topic tags observations had before the layers. Not shown since 2026-11-29 (they were put on nearly
  // every card in the interviews); kept here, and in saved boards, in case they come back.
  TYPES: [
    { name: 'People', description: 'A specific person, team or organisation' },
    { name: 'Culture', description: 'Shared values, habits and unwritten expectations' },
    { name: 'Rules', description: 'Written policies, contracts, regulations and laws' },
    { name: 'Structures', description: 'How work, roles and decisions are organised' },
    { name: 'Money', description: 'Budgets, costs and markets' },
    { name: 'Technology', description: 'Tools, systems and technical change' },
    { name: 'Wider trends', description: 'A direction society, politics or the environment is moving in' }
  ],

  // How the three steps are shown. Two looks are being compared:
  //   'line': a line of text above the question, inside the board; the current step is bold and underlined.
  //   'rail': a narrow rail down the left edge of the board, with the steps under one another; the current
  //           step is bold with a heavy line beside it.
  // To see the other one without changing this, add ?steps=rail or ?steps=line to the address of the page.
  STEPS_STYLE: 'rail',

  // The stages of the work, in the order of the switch at the bottom left of the board. All of them show
  // the same board; each stage adds one thing to it.
  //   map: the broker maps observations around the aim.
  //   A stage with a `scale`: a scale appears behind the cards, running from `up` at the top to `down` at
  //   the bottom, and the broker drags each observation up or down on it. The cards start where they are
  //   on the map. Where they are put here does not move them on the map.
  //   A stage with `columns` as well: a bar appears across the top, above the observations, with one part
  //   per name, and the broker adds actions and puts each in a part. + Action shows in this stage.
  //   `question` and `how` are shown at the top left of the board while the stage is showing.
  // Change the texts freely but keep the ids: they are the names the places are saved under.
  // Earlier kinds of view (bands, two axes, depth) are no longer in the switch; their code is still in
  // js/canvas.js and their entries are kept below as comments.
  // The depth view was taken out of the switch on 2026-11-25 (see the spec, "To be designed later"). The
  // code that draws it is still in js/canvas.js; adding this entry back to VIEWS brings it back:
  //   { id: 'depth', label: 'Depth', waiting: 'No arrows',
  //         question: 'What lies underneath?',
  //         how: 'Your arrows decide the order: under each card are the reasons behind it. The lowest card in a chain is where to ask why once more.',
  //         rows: ['On the surface', 'Reasons behind it', 'Reasons behind those'] }
  // The first step, before the board: the questions about the aim, on a page of their own in the middle of
  // the window. It is not one of VIEWS because it shows no board. `question` is the step's opening sentence, shown in the top left corner like the other steps'.
  REFLECT: { id: 'reflect', label: '1  Reflect', question: 'Take a moment to reflect on the future you want to steer towards, and why it matters to you.',
    how: 'Answer as many of the questions as you like. Only your aim is needed: it stays in view through the rest of the work.' },
  // The last step, after the board: a page like Reflect's, where the broker comes back to the aim, sees the
  // takeaways they wrote in their analyses, and puts what they now see into words (Iida, 2026-11-29; from the
  // interviews: people want something to carry away in their own words, and words for others). Like REFLECT
  // it is not one of VIEWS. `questions`: the ids are the names the answers are saved under; keep them.
  // Called "Carry on" at first (Iida: taking the reflections into one's work). She asked for a better name;
  // "Put into words" was too long, "Articulate" is the same in one word (a trial). The id stays `carry`.
  CARRY: { id: 'carry', label: '4  Articulate',
    question: 'Finally, put what you have seen into words you can carry into your work.',
    how: 'Rewrite your aim if it has changed on the way.',
    questions: [
      { id: 'seen', text: 'What do you see now that you did not see before?' },
      // Until late on 2026-11-29: 'How would you say it to someone who does not see it yet?', which Iida found hard to answer.
      { id: 'say', text: 'Who needs to hear this, and what would you tell them?' }
    ],
    // The button at the foot of the page: opens the browser's print window, where the page can be saved as
    // a PDF. `reflect` is the heading of the first part of that document.
    // Beside it, a button that saves the board file (the same as in the Save menu of the toolbar). Its name says
    // that the file can be edited later, and so that the PDF cannot; a grey line under each was taken out
    // again (Iida: the name is enough).
    // `save` is one small grey line above the two buttons (Iida: so that people know they are saving more
    // than this page). It must not say "all": the PDF leaves out the Observe map, the file does not.
    // Above the takeaways the broker wrote in Analyze, shown between the aim and the questions for reading
    // while answering (a tester had forgotten them by this page, 2026-12-07; they were taken off once
    // because the PDF has them). Nothing is shown if none were written.
    takeaways: 'Your takeaways from Analyze',
    save: 'Save your reflections and analyses.',
    pdf: 'Save as PDF',
    file: 'Save as editable file',
    reflect: 'Reflect' },
  VIEWS: [
    { id: 'map', label: '2  Observe',
      question: 'Now look at where you are steering from.',
      // Until 2026-12-11 this named the three layers ("on every level: the day to day, rules and routines,
      // beliefs and the bigger picture. Then look for what connects one level to another."). Taken out with
      // the layers (FACTOR_EDITOR.layerWritten), so that the text does not suggest categories.
      how: 'Map what you notice around your aim. Then look for what connects one observation to another.' },
    // Until 2026-11-26 this stage was '2  Influence': 'Are your observations within your field of influence?',
    // 'Drag each card up or down. At the top is what you can change yourself, at the bottom what is out of
    // your hands.', scale 'I can change this' / 'Out of my hands'. Reworded for the afternoon interview to
    // try a stage about thinking (what in the surroundings is akin to the broker's own aspirations) rather
    // than about acting. The id is unchanged, so places saved under the old meaning are still shown.
    // Since 2026-11-27 the broker chooses what the scale stands for (see LENSES below), and can add a
    // second one from left to right. `scale` here only says that this stage has one.
    // The corner holds the step's own sentence and guidance, as in the other steps, and under them the row
    // of analyses. The question of the analysis that is showing is the title of its area on the board.
    { id: 'influence', label: '3  Analyze',
      question: 'Then read your map in the light of your aim.',
      how: 'Choose an analysis, then drag each card to where it belongs. If you notice something new on the way, add it as an observation. Observations are the same in every step and every analysis.',
      scale: { up: 'I can change this', down: 'Out of my hands' } },
    // `hidden: true` keeps a stage out of the steps without removing it, so boards keep their actions and
    // where they were put. Take the line out to bring the stage back.
    { id: 'actions', label: '4  Act', hidden: true,
      question: 'What actions can you take to reach your aim?',
      how: 'Start from what you can influence, and think beyond what you can do alone. Click on the timeline to add an action, then drag from its black arrow to the observation it is about.',
      scale: { up: 'I can change this', down: 'Out of my hands' },
      columns: ['This week', 'This quarter', 'This year', 'Later'] }
  ],
  // What the broker can compare observations by in the stage with a scale. Each has a name and the two
  // ends of its scale: `high` is the top (or the right), `low` the bottom (or the left). The first one is
  // what a new board starts with, up and down. The broker can change the words at the ends, or choose
  // LENS_OWN and write their own. LENS_NONE is the choice that leaves out the second scale.
  // The scales of the ready-made analyses in the menu (PRESETS, those not hidden) are offered after these,
  // under the names they have there, so that a broker can put one of them against another scale (a tester
  // asked for this, 2026-12-07). If one has the same name as a lens here, the lens here is the one offered.
  LENSES: [
    // Taken out on 2026-11-29, when depth became a tag on each observation:
    //   { name: 'Depth', high: 'Everyday practice', low: 'Values and worldviews' },
    // Parked on 2026-11-29 (see the spec, To be designed later):
    //   { name: 'Influence', high: 'I can change this', low: 'Out of my hands' },
    { name: 'Importance', high: 'Matters a lot', low: 'Matters little' },
    // In place of 'Pace of change' (Changes fast / Changes slowly) since 2026-11-29: with Importance it
    // shows the easy wins and the hard battles worth having.
    { name: 'Ease of change', high: 'Easy to shift', low: 'Hard to shift' },
    { name: 'Shared understanding', high: 'Everyone means the same', low: 'Groups mean different things' },
    { name: 'Open to question', high: 'Openly questioned', low: 'Never questioned' },
    // Put in on 2026-11-29 to try out; Iida had parked it and may take it out again.
    { name: 'For and against', high: 'Works for my aim', low: 'Works against it' }
  ],

  // Ready-made analyses, offered when the broker adds an analysis, above the choice to pick their own
  // lenses. Each has a title (the name on its button), a question and one line of guidance (shown under
  // the row of buttons while it is the one showing, in place of the stage's own), its scales (`v` up and down: `high` is the top; `h` from left to right: `high` is the right)
  // and, with two scales, a name for each quarter (top left, top right, bottom left, bottom right). The
  // first one is what a new board starts with. Keep the ids: they are saved in the board.
  // The ready-made analysis a new board starts with (an id from PRESETS).
  PRESET_DEFAULT: 'future',
  // `layers`: which layers of observations an analysis takes in when it is added (ids from LAYERS; all of
  // them if left out). The broker can change it under the row of analyses. Observations with no layer are
  // always in. `hidden: true` keeps one out of the menu; boards that have it still show it.
  // `why` is one line under the analysis's question, in its panel: what the analysis is good for.
  PRESETS: [
    // After Three Horizons (Sharpe): pockets of the future are already in the present. Two scales of
    // opposites, like the other analyses: whether something belongs to the future the broker imagines or to
    // how things are today, and whether it is growing or fading. Nothing is quoted from what the broker
    // wrote: the tool cannot know what or how they wrote there.
    // The bottom end was "Part of how things are today" for an hour: Iida pointed out that everything on the
    // map is how things are today, so it is no opposite. The scale is which present a card belongs to: the
    // one the broker steers towards or the one they steer away from. The quarters say what is happening to
    // the things in them ("Signs of the future" and "What keeps today in place" / "Here to stay" went: a
    // future can be good or bad, and the last one read as a question).
    // Earlier forms, all on 2026-11-29: one scale (already part of the future you imagine / still what
    // people take for granted) that quoted the Reflect answers at its ends; then for an evening "What is
    // already working for your aim?" (Works for / against your aim x Just beginning / Well established;
    // Seeds to grow, Wins to build on, Early warnings, What keeps today in place), which was the helps /
    // holds back question again and overlapped with Easy wins.
    { id: 'future', title: 'Signs of the future',
      summary: 'Where the future you imagine is already showing, and what is giving way.',
      question: 'Where is the future you imagine already showing?',
      why: 'Brokering rarely starts from nothing. Find what already points your way.',
      how: 'Drag each observation to whether it belongs to the future you imagine or to what you want to leave behind, and whether it is growing or fading.',
      v: { name: 'Future or past', high: 'Part of the future you imagine', low: 'Part of what you want to leave behind' },
      h: { name: 'Growing or fading', high: 'Growing', low: 'Fading' },
      quarters: { tl: 'At risk of being lost', tr: 'Taking root', bl: 'On its way out', br: 'Tightening its hold' } },
    // Out of the menu since 2026-11-29: depth is now a tag on each observation, not something to sort by.
    { id: 'depth', title: 'Depth', hidden: true,
      summary: 'From everyday practice down to values and worldviews.',
      question: 'How deep does each observation go?',
      how: 'Drag what you meet in daily work to the top, and what comes from values and worldviews to the bottom.',
      v: { name: 'Depth', high: 'Everyday practice', low: 'Values and worldviews' } },
    // Out of the menu since late on 2026-11-29 (Iida): not one of the ready-made analyses. Its two scales stay in
    // LENSES, as ideas for those who choose their own.
    // Beliefs are left out: on the example maps they all landed in "Worthy battles".
    { id: 'wins', title: 'Easy wins and worthy battles', hidden: true, layers: ['everyday', 'patterns'],
      summary: 'What matters, and how easy it is to shift.',
      question: 'Where are the easy wins, and which battles are worth it?',
      why: 'A broker cannot push everywhere. See where a small push is enough, and what is worth a long effort.',
      how: 'Drag each observation to how much it matters and how easy it is to shift.',
      v: { name: 'Importance', high: 'Matters a lot', low: 'Matters little' },
      h: { name: 'Ease of change', high: 'Easy to shift', low: 'Hard to shift' },
      quarters: { tl: 'Worthy battles', tr: 'Easy wins', bl: 'Let go', br: 'Small extras' } },
    // After Carlile (2004), cited in Keli's thesis: knowledge moves between groups by transfer where the
    // meaning is shared, by translation where it is not, and by negotiation where interests differ. The
    // frame tells a misunderstanding from a disagreement. (Before this, for an hour on 2026-11-29, the
    // third one was 'Common ground and divides': Depth against shared understanding.)
    // Beliefs are left out: the frame is about what people mean and want in a concrete matter.
    { id: 'translate', title: 'Translate or negotiate', layers: ['everyday', 'patterns'],
      summary: 'Tell a misunderstanding from a real disagreement.',
      question: 'Do the people involved misunderstand each other, or do they disagree?',
      why: 'Much of brokering is telling these apart: a misunderstanding calls for translating, a disagreement for negotiating.',
      how: 'Think of the people each observation involves. Drag it to how alike they understand it and how far they want the same thing.',
      // The ends say who: the people the observation involves. "Understand", not "see", since 2026-12-07: a
      // tester could not tell "see it the same way" from "want the same thing" and suggested the word.
      v: { name: 'Shared interest', high: 'People want the same thing', low: 'People want different things' },
      h: { name: 'Shared understanding', high: 'People understand it the same way', low: 'People understand it differently' },
      quarters: { tl: 'Translate', tr: 'Common ground', bl: 'Untangle first', br: 'Negotiate' } }
    ,
    // THE ONE SURE KEEPER (Iida, 2026-11-29): "this one works actually really well"; it is to be one of the
    // analyses the tool comes with.
    // From the thesis: what has been thought but not said (302), who gets defensive (318), when words land (312).
    { id: 'unsaid', title: 'Said and unsaid',
      summary: 'What is talked about openly, what is not, and how people react.',
      question: 'What can be said here, and what cannot?',
      why: 'Brokers often say what others leave unsaid. See where the silences are.',
      how: 'Drag each observation to how openly it is talked about, and how people react when it comes up.',
      v: { name: 'How people react', high: 'People are open to it', low: 'People get defensive' },
      h: { name: 'Said or unsaid', high: 'Talked about openly', low: 'Not said aloud' },
      quarters: { tl: 'Ready to be raised', tr: 'Open conversation', bl: 'Taboo', br: 'Sore spots' } },
    // Put in on 2026-12-10 for Iida to try. The one analysis with columns in place of scales: `groups` makes
    // it so. The columns in `first` are always there; after them comes one per group the broker works
    // between, named in the analysis's panel (`ask` is the question there, `lines` what is written faintly
    // on each empty line, and what a column is called until its group has a name). The groups come last so
    // that naming one more adds a column at the right end and no card ends up under another heading. An
    // observation that has not been put in a column yet waits in a pile to the left of them.
    // Where it comes from: the thesis (brokers notice whose perspective is missing), two brokers'
    // interviews (what the other side does not see; observations "come from some point") and a trial with
    // five example boards on 2026-12-10, where a line between two groups was too few for most situations
    // and "sees" was read three ways, hence columns and "knows about". Every wording here is Claude's.
    { id: 'knows', title: 'Who knows what',
      summary: 'What each group you work between knows about, and what only you see.',
      question: 'Who knows about this?',
      why: 'A broker carries what one group knows to the others. See what there is to carry, and whose view is missing from your map.',
      how: 'Name the groups you work between. Drag each observation under those who know about it.',
      groups: { ask: 'Which groups do you work between?',
        lines: ['First group', 'Second group', 'Third group', 'Fourth group'],
        first: ['Only me', 'Everyone'] } },
    // In columns like Who knows what, added 2026-12-11 at Iida's request: who shares the broker's goals and way
    // of seeing, who might oppose, and why. The why is in the observations under each group, so it rests on
    // something seen or heard. Every wording here is Claude's.
    { id: 'wants', title: 'Who wants what',
      summary: 'What each group is after, beside what you are after.',
      question: 'Whose aim or way of seeing does this show?',
      why: 'People support or oppose for reasons. See who is after the same as you, who is after something else, and what tells you so.',
      how: 'Name the groups you work between. Drag each observation under the one whose aim or way of seeing it shows.',
      groups: { ask: 'Which groups do you work between?',
        lines: ['First group', 'Second group', 'Third group', 'Fourth group'],
        first: ['Me'] } },
    // Brought back on 2026-11-29 beside Translate or negotiate, for Iida to compare the two.
    // Out of the menu since 2026-11-29, with Depth: one of its two scales is depth.
    { id: 'ground', title: 'Common ground and divides', hidden: true,
      summary: 'Where people already see things the same way, and where they do not.',
      question: 'Where is there common ground, and where are the divides?',
      how: 'Drag each observation to how deep it goes and how alike people see it. The left side is where someone is needed to translate between groups.',
      v: { name: 'Depth', high: 'Everyday practice', low: 'Values and worldviews' },
      h: { name: 'Shared understanding', high: 'Seen the same way', low: 'Seen differently' },
      quarters: { tl: 'Misunderstandings', tr: 'Common ground', bl: 'Deep divides', br: 'Shared beliefs' } }
  ],
  // An analysis in columns (one whose entry above has `groups`): how many groups the broker can name, and how
  // many columns for groups there are before any has a name.
  GROUPS_MAX: 4,
  GROUPS_MIN: 2,
  // How wide a column is, and how high the columns are at least (they grow with what is put in them).
  GROUP_COLUMN_WIDTH: 300,
  GROUP_COLUMN_HEIGHT: 700,
  // The last choice when adding an analysis: the broker picks the lenses.
  // `name` is what is written faintly where the broker can give their own analysis a name (a tester asked
  // for this, 2026-12-07; the name is shown on its tab and in the PDF). Until it has one it goes by its scales.
  PRESET_OPEN: { name: 'Name your analysis', title: 'Your own lenses', summary: 'Compare your observations by lenses you choose.',
    question: 'How do your observations compare?',
    why: 'Choose one or two lenses to compare your observations by. You can change the words at each end.',
    how: 'Choose what to compare by, then drag each card into place.' },
  // The analyses are a row of buttons above the scales: one per analysis (named after its scales), one that
  // adds another and one that removes the one that is showing.
  ANALYSIS: {
    // The heading of the analysis's panel, and the question at its foot, answered in the broker's own words.
    title: 'Analysis',
    // Above the three layer buttons. No line under it: Iida found that too much text.
    layers: 'Filter included observations',
    takeaway: 'What are your key takeaways from this analysis?',
    add: '+ New analysis',
    // The name of the cross at the end of an analysis's box (for screen readers), and the button that confirms.
    remove: 'Remove',
    removeQuestion: 'Remove this analysis? The cards stay on your map; only this arrangement of them is removed.'
  },
  LENS_OWN: 'Your own',
  LENS_NONE: 'None',
  LENS_LABELS: { v: 'Up and down', h: 'Left to right' },
  LENS_ENDS: { v: { high: 'At the top', low: 'At the bottom' }, h: { low: 'On the left', high: 'On the right' } },
  // The view with two axes (influence and time together), used for a few hours on 2026-11-25:
  //       { id: 'matrix', label: 'Influence and time',
  //         question: 'Where can you act, and when?',
  //         how: 'Drag each card into place: higher is more in your hands, further right is further ahead.',
  //         axes: { up: 'I can change this', down: 'Out of my hands', left: 'Now', right: 'Far ahead' } }
  // Time and Influence were two separate views with bands before that. The code for bands is still in js/canvas.js; these entries bring them back:
  //       { id: 'time', label: 'Time', across: true, aimAtEnd: true, waiting: 'Not placed',
  //         question: 'What comes first, and what comes later?',
  //         how: 'Drag each card to where it belongs on the way to your aim.',
  //         bands: ['Already there', 'Happening now', 'Coming next', 'Further ahead'] },
  //       { id: 'influence', label: 'Influence', waiting: 'Not placed',
  //         question: 'Where can you act?',
  //         how: 'Drag each card to how much you can do about it.',
  //         bands: ['I can change this', 'I can influence this', 'Out of my hands'] }
  // The size of the area between the axes, in board units.
  // The height of the action area, in board units. It is as wide as the scale under it.
  ACTION_BAR_HEIGHT: 340,
  MATRIX_WIDTH: 1500,
  MATRIX_HEIGHT: 900,
  // The size of a band in board units: how wide a column is, and how tall a row is.
  BAND_COLUMN_WIDTH: 480,
  BAND_ROW_HEIGHT: 360,

  // The choices shown when a connection is selected.
  CONNECTION_MENU: { none: 'Line', one: 'One way', both: 'Both ways', reverse: 'Reverse' },

  HORIZONS: [
    { id: 'now', label: 'Now' },
    { id: 'while', label: 'Takes a while' },
    { id: 'long', label: 'Long process' }
  ],

  // The questions in the aim editor. The first is the main question: its answer is the aim shown on the
  // board. The others are helping questions, asked before it to help the broker get to that one sentence.
  // The ids are the names the answers are saved under; change the text freely but keep the ids.
  // Answers to questions that are no longer asked ('What is the context in which you will work on this?',
  // 'What do you want to change?'). They are kept in saved boards and not shown.
  ASPIRATION_KEPT: ['context', 'challenge'],
  ASPIRATION_QUESTIONS: [
    // Reworded on 2026-11-26 to bring out the broker's own why (values, reasons, the future they imagine),
    // following the thesis: aspirations as the capacity to envision and steer toward a future (Appadurai),
    // and brokers doing work in line with their personal values (section 4.3). Before that they were:
    // 'In one sentence, what are you aiming to achieve?', 'What do you want to challenge about how things
    // are done today?', 'Why is this important to you?', 'What kind of a timeframe are we facing?'.
    // The ids are unchanged; 'timeframe' now holds the answer about the future.
    // "Aim", not "aspiration", since 2026-11-29: one word for it everywhere in the tool. The questions before
    // this one are the aspiration (the future, the values); this sentence is the aim it is turned into.
    { id: 'aim', text: 'In one sentence, what are you aiming for?' },
    // Since 2026-11-29 there are three helping questions, in this order. The first is the one that makes this
    // a brokering tool and not a tool for any goal at all: it starts from a difference in ways of thinking
    // (interview of 26 November; the thesis on brokers challenging an underlying premise). The second asks
    // for the values under it, the third for the future the broker imagines. ('What do you want to change, and
    // where?' was the third for an hour; Iida wanted the future back.)
    { id: 'difference', text: 'What do people around you take for granted that you see differently?' },
    { id: 'why', text: 'Why does that matter to you? What do you value here?' },
    { id: 'timeframe', text: 'What future do you imagine if this changes?' }
  ],

  // The page shown before the tool itself, on a board that is new and empty: what the tool is for, and the
  // choice of what the work is about, the broker's own aim or an aim shared with others (Iida, 2026-12-08,
  // after the interview of 30 November: what one writes around one's own aim differs from what one writes
  // around a common one, and the choice should be made knowingly, before the first step). It is about the
  // kind of aim, not about how many people sit at the screen (Iida, the same day, on a first version that
  // asked "on my own" or "together with others"). The choice is saved with the board as `mode` and can be
  // changed at any time at the top of the Reflect page, where the same two names are shown. A board with
  // no choice (made in an earlier version) counts as 'own'. Keep the ids.
  // The wording is Iida's of 2026-12-10, shortened with Claude the same day; `later` and `choose` are Claude's.
  WELCOME: {
    title: 'Welcome to the Brokers’ tool',
    // `text` belongs with the title, as the welcome; `intro` leads into the question and sits just above it
    // (Iida's wording and division, 2026-12-10).
    text: 'Brokers work between worlds: between teams, fields or organisations that see the same thing differently. This tool helps you make sense of that entangled landscape, find your way in it and create new common ground.',
    intro: 'To start, think of a specific aim you have: anything from a change you want to see in the world to a policy change in your organisation. It will become clearer as you work, so don’t overthink it.',
    question: 'What do you want to make sense of?',
    // Each box holds its name and its `points` as a list of full sentences (Iida's wording of 2026-12-10,
    // shortened the same day at her request: two points each, and no line leading into them).
    options: [
      { id: 'own', name: 'My own aim',
        points: [
          'You see something that people around you don’t see.',
          'You want to bring your values into your work.'
        ] },
      { id: 'shared', name: 'A shared aim',
        points: [
          'You are working towards it with a team, a project or a partnership.',
          'You might fill this in together with someone.'
        ] }
    ],
    // A click on one of the two chooses it (and shows its `more` under them, if it has one); the tool opens
    // from a button of its own (Iida, 2026-12-08). `later` is one small line beside that button.
    // `choose` takes the place of `later` when Start is pressed before one of the two is chosen.
    start: 'Start',
    later: 'You can change this later.',
    choose: 'Choose one of the two to start.'
  },
  // The page shown in place of the welcome page whenever the tool is opened and this browser already holds
  // work (Iida, 2026-12-08): continue, from this browser or from a saved file, or start anew. A click on
  // one of the two boxes shows what follows from it under them. Starting anew clears the work in the
  // browser, so it says so and offers to save a file first; the welcome page follows.
  // All the wording here is Claude's first version.
  WELCOME_BACK: {
    title: 'Welcome back',
    question: 'Continue your previous work, or start anew?',
    options: [
      { id: 'continue', name: 'Continue previous work', text: 'Pick up where you left off.' },
      { id: 'new', name: 'Start anew', text: 'Begin with an empty board.' }
    ],
    browser: 'Continue with what is in this browser',
    file: 'Open a saved file from your computer',
    warning: 'Starting anew clears the work that is in this browser. Save it as a file first if you want to keep it.',
    save: 'Save as a file',
    start: 'Start anew'
  },
  // The wording that is different when the aim is a shared one. Whatever is not listed here is the same as
  // for the broker's own aim. The answers are saved under the same names in both, so changing the choice
  // changes the questions and keeps what was written. `REFLECT` and `CARRY`: the step's sentence and
  // guidance; `ASPIRATION` and `CARRY.questions`: the question by its id.
  // From the interview of 30 November: questions around a common aim should be less laden with one person's
  // values (Iida's example: listing the different ways of seeing the matter that are found in the
  // organisation), and the ending is of the kind "what did we learn, and what do we do next". The question
  // "What do you see now that you did not see before?" suits both. None of it assumes that several people
  // are writing. All the wording here is Claude's first version.
  SHARED: {
    REFLECT: { question: 'Take a moment to reflect on the future you and others want to steer towards, and why it matters to each of you.',
      how: 'Answer as many of the questions as you like. Only the shared aim is needed: it stays in view through the rest of the work.' },
    ASPIRATION: {
      aim: 'In one sentence, what are you aiming for together?',
      difference: 'In what different ways do the people involved see this?',
      why: 'What matters to each of them here?',
      timeframe: 'What future do you imagine if this goes well?'
    },
    CARRY: { how: 'Rewrite the shared aim if it has changed on the way.',
      questions: { say: 'What have you learned, and what happens next?' } }
  },

  // Shown in the Instructions panel, as numbered steps followed by short tips.
  INSTRUCTIONS: [
    'Start with step 1, Reflect: the questions there lead to your aim.',
    'In Observe, add observations: what you notice around your aim. Look for what connects one observation to another.',
    'In Analyze, choose an analysis and drag each card to where it belongs. Write down your takeaways.',
    'In Articulate, put what you now see into words, and save it as a PDF or a file.'
  ],
  // Who to get in touch with about the tool, at the foot of the Instructions and of the window about the
  // beta: a line that names Iida (her request, 2026-12-01: friendlier, and plain that the number is hers;
  // the words are Claude's), then on one line under it the addresses and, if `phone` is filled in, the
  // telephone number. Nothing is shown while `emails` is empty.
  CONTACT: {
    text: 'Questions or thoughts? Contact Iida:',
    emails: ['iida.palosuo@helsinki.fi', 'iida.palosuo@gmail.com'],
    phone: '+358 45 650 3857'
  },
  // A line at the bottom of the board. Empty for now: everything opens with a single click.
  BOARD_HINT: '',

  INSTRUCTIONS_TIPS: [
    'To connect two cards, drag from the black arrow on the right edge of one to the other.',
    'Click a connection to make it an arrow or to turn it round.',
    'Scroll to zoom. Drag empty space to move around.',
    'To copy a card, click it and press Ctrl+C (Cmd+C on a Mac), then Ctrl+V to paste.',
    'Your work is saved in this browser as you go. Save keeps a copy on your computer, and Open file brings it back.'
  ]
};
