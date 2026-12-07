/* Voyacosmo Book Club — the book list. Edit here or use add.html; index.html reads this file. */
  /* ---------------------------------------------------------------
     YOUR BOOKS. Add one object per book. Order doesn't matter — the
     list is sorted by date automatically (undated books go last).
     country: must match the world map's spelling, e.g. "Russia", "Colombia",
              "United States of America", "United Kingdom", "Czechia", "Japan".
     isbn:    used to fetch the cover from Open Library. Any edition works;
              if the cover is missing, try another edition's ISBN.
     coverId: optional. An Open Library cover ID (no rate limit). Beats isbn.
     cover:   optional. Your own image path (e.g. "covers/mine.jpg"). Beats both.
     anchor:  optional [longitude, latitude] for the route dot (defaults to the country's center).
     date:    optional "YYYY-MM-DD" for when the club read it. Powers the year
              picker on the map (a book with no date only shows under "All years")
              and the "This month's pick" hero card, which auto-picks whichever
              book's date falls in the current month.
     endDate: optional "YYYY-MM-DD" for a book read over several months. The book
              then counts as the pick for every month from date through endDate.
     event:   optional. What the club is doing for that book, e.g. "Dinner at a Japanese restaurant".
     spark:   optional. One line on why we picked it / the inspiration behind it.
     --------------------------------------------------------------- */
  const BOOKS_RAW = [
    {
      title: "The Brothers Karamazov",
      author: "Fyodor Dostoevsky",
      country: "Russia",
      isbn: "9780374528379",
      coverId: 10458920,
      anchor: [37.62, 55.75],
      date: "2025-01-20",
      endDate: "2025-02-15",
      blurb: "Three brothers, one murdered father, and a long argument about faith, doubt and responsibility.",
      colors: ["#5b2a2f", "#f3d9b1"]
    },
    {
      title: "Misery",
      author: "Stephen King",
      country: "United States of America",
      isbn: "9781501143106",
      coverId: 13394752,
      anchor: [-77.03, 38.90],
      date: "2025-03-15",
      blurb: "A novelist's number one fan keeps him alive — and captive — until he writes the book she wants.",
      colors: ["#4a0e0e", "#e8dcae"]
    },
    {
      title: "Chronicles",
      author: "Bob Dylan",
      country: "United States of America",
      isbn: "9780743244589",
      coverId: 473399,
      anchor: [-77.03, 38.90],
      date: "2025-04-15",
      blurb: "Bob Dylan's own telling of Greenwich Village, fame, and the making of a voice that reshaped American song.",
      colors: ["#1c2b3a", "#e8dcae"]
    },
    {
      title: "One Hundred Years of Solitude",
      author: "Gabriel García Márquez",
      country: "Colombia",
      isbn: "9780060883287",
      coverId: 38979,
      anchor: [-74.07, 4.71],
      date: "2025-07-15",
      blurb: "Seven generations of the Buendía family rise and fall in the town of Macondo.",
      colors: ["#1f5a54", "#f6e6a8"]
    },
    {
      title: "The Death of Artemio Cruz",
      author: "Carlos Fuentes",
      country: "Mexico",
      isbn: "9780374531805",
      coverId: 15249169,
      anchor: [-99.13, 19.43],
      date: "2025-08-15",
      blurb: "A dying press baron relives the choices, betrayals and ambitions of his rise through revolutionary Mexico.",
      colors: ["#5a3116", "#f0d9a8"]
    },
    {
      title: "Edgar Allan Poe: Collected Tales and Poems",
      author: "Edgar Allan Poe",
      country: "United States of America",
      anchor: [-77.03, 38.90],
      date: "2025-10-15",
      blurb: "A dive into Poe's gothic short stories and poems — dread, obsession and the macabre.",
      colors: ["#1a1a1a", "#c9a15a"]
    },
    {
      title: "A Happy Death",
      author: "Albert Camus",
      country: "Algeria",
      isbn: "9780679764007",
      anchor: [3.06, 36.75],
      date: "2025-12-15",
      blurb: "Camus's early, sun-drenched novel about a man who kills for his freedom and searches for how to die happy.",
      colors: ["#0e3a4a", "#f2d98c"]
    },
    {
      title: "War and Peace",
      author: "Leo Tolstoy",
      country: "Russia",
      isbn: "9781533655561",
      coverId: 10489627,
      anchor: [37.62, 55.75],
      date: "2026-01-15",
      endDate: "2026-04-15",
      blurb: "Napoleon's invasion of Russia, and the loves and reckonings of three families caught up in it.",
      colors: ["#5c1f1f", "#e8c9a0"]
    },
    {
      title: "Thousand Cranes",
      author: "Yasunari Kawabata",
      country: "Japan",
      isbn: "9780679762652",
      coverId: 421233,
      anchor: [139.69, 35.68],
      date: "2026-05-15",
      blurb: "A tea ceremony pulls a young man into his late father's tangled love affairs.",
      colors: ["#2c3a2e", "#f2e3c6"]
    },
    {
      title: "The Passion According to G.H.",
      author: "Clarice Lispector",
      country: "Brazil",
      isbn: "9780811219686",
      coverId: 13712541,
      anchor: [-47.93, -15.78],
      date: "2026-06-15",
      blurb: "A sculptor's ordinary morning collapses into a shattering, mystical crisis after she kills a cockroach.",
      colors: ["#3a1f3a", "#e0b8d8"]
    },
    {
      title: "We Die Alone",
      author: "David Howarth",
      country: "Norway",
      isbn: "9781599210636",
      coverId: 2005950,
      anchor: [10.75, 59.91],
      date: "2026-07-15",
      blurb: "A Norwegian resistance fighter's near-impossible escape across arctic Norway, hunted by the Nazis.",
      colors: ["#16324a", "#dbe7f0"]
    },
    {
      title: "The Chosen One",
      author: "E. Douglas Brown",
      country: "Canada",
      isbn: "9781403397720",
      coverId: 1741811,
      anchor: [-75.69, 45.42],
      date: "2026-08-15",
      blurb: "Add a blurb here — and double-check the author/ISBN for this one; we couldn't confirm the exact edition.",
      colors: ["#2b2b52", "#d8c9e8"]
    },
    {
      title: "Martyr!",
      author: "Kaveh Akbar",
      country: "Iran",
      isbn: "9780593537619",
      coverId: 14562207,
      anchor: [51.39, 35.69],
      date: "2026-09-15",
      blurb: "An Iranian-American poet obsessed with martyrdom searches for meaning in his mother's death and his own recovery.",
      colors: ["#3a1414", "#e8b98c"]
    },
    {
      title: "Siddhartha",
      author: "Hermann Hesse",
      country: "India",
      isbn: "9780553208849",
      coverId: 6456720,
      date: "2025-11-15",
      anchor: [77.21, 28.61],
      blurb: "A wealthy young Brahmin renounces comfort to seek enlightenment along the banks of a river.",
      colors: ["#2e4a34", "#e8d9a0"]
    },
    {
      title: "Devil in the White City",
      author: "Erik Larson",
      country: "United States of America",
      isbn: "9780375725609",
      date: "2025-05-15",
      anchor: [-77.03, 38.90],
      blurb: "The architect of the 1893 World's Fair and the serial killer who stalked its fairgrounds, intertwined in Gilded Age Chicago.",
      colors: ["#1c1c1c", "#d4af6a"]
    },
    {
      title: "Every Man for Himself and God Against All",
      author: "Werner Herzog",
      country: "Germany",
      isbn: "9780593490297",
      coverId: 14434171,
      date: "2025-09-15",
      anchor: [13.40, 52.52],
      blurb: "Werner Herzog's own hallucinatory memoir of a childhood in ruins and a life spent chasing the impossible shot.",
      colors: ["#2a2a2a", "#c9c9c9"]
    },
        {
      title: "Father Goriot",
      author: "Honoré de Balzac",
      country: "France",
      isbn: "9780140440171",
      coverId: 8126396,
      date: "2025-06-15",
      anchor: [2.35, 48.85],
      blurb: "A doting father sacrifices everything for his ungrateful daughters in Balzac's portrait of Restoration Paris.",
      colors: ["#4a2c1a", "#e0c9a0"]
    },
    {
      title: "Invisible Cities",
      author: "Italo Calvino",
      country: "Italy",
      isbn: "9780156453806",
      coverId: 11712441,
      anchor: [12.50, 41.90],
      date: "2026-10-15",
      blurb: "Marco Polo describes fantastical cities to Kublai Khan, each one a quiet meditation on memory, desire, and what a place really is.",
      colors: ["#2a3a4a", "#e8d9b0"]
    },
    {
      title: "Picnic at Hanging Rock",
      author: "Joan Lindsay",
      country: "Australia",
      isbn: "9780140031492",
      anchor: [149.13, -35.28],
      date: "2026-11-15",
      blurb: "On Valentine's Day 1900, three schoolgirls and a teacher vanish during a picnic at an Australian rock formation, leaving a community unsettled and a mystery that lingers.",
      colors: ["#193843", "#c2e0eb"]
    }
  ];
