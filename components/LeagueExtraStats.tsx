const rankings = [
  {
    "title": "Cartellini gialli",
    "columns": [
      "Gialli",
      "Espulsioni"
    ],
    "rows": [
      [
        "Gabriele Bracaglia",
        5,
        0
      ],
      [
        "Alessandro Deiola",
        4,
        0
      ],
      [
        "Danilo Veiga",
        4,
        0
      ],
      [
        "Jamil Siebert",
        4,
        0
      ],
      [
        "Jesper Karlström",
        4,
        0
      ],
      [
        "Leo Østigård",
        4,
        0
      ],
      [
        "Mariano Troilo",
        4,
        0
      ],
      [
        "Kialonda Gaspar",
        3,
        1
      ],
      [
        "Lorenzo Lucchesi",
        3,
        1
      ],
      [
        "Anthony Oyono",
        3,
        0
      ]
    ]
  },
  {
    "title": "Espulsioni",
    "columns": [
      "Espulsioni",
      "Gialli"
    ],
    "rows": [
      [
        "Kialonda Gaspar",
        1,
        3
      ],
      [
        "Lorenzo Lucchesi",
        1,
        3
      ],
      [
        "Johan Vásquez",
        1,
        2
      ],
      [
        "Kristian Thorstvedt",
        1,
        2
      ],
      [
        "Donyell Malen",
        1,
        1
      ],
      [
        "Eljif Elmas",
        1,
        1
      ],
      [
        "Abdoulaye Ndiaye",
        1,
        0
      ],
      [
        "Adam Obert",
        1,
        0
      ],
      [
        "Gianluca Gaetano",
        1,
        0
      ],
      [
        "Luca Marianucci",
        1,
        0
      ]
    ]
  },
  {
    "title": "Passaggi completati",
    "columns": [
      "Ogni 90′",
      "Precisione"
    ],
    "rows": [
      [
        "Máximo Perrone",
        85.4,
        "94,6%"
      ],
      [
        "Samuele Ricci",
        79.9,
        "95,0%"
      ],
      [
        "Luka Modrić",
        76.8,
        "92,0%"
      ],
      [
        "Alessandro Bastoni",
        76.8,
        "91,6%"
      ],
      [
        "Hakan Çalhanoğlu",
        76.5,
        "91,4%"
      ],
      [
        "Pape Sarr",
        76.2,
        "94,3%"
      ],
      [
        "Jacobo Ramón",
        76.2,
        "92,8%"
      ],
      [
        "Ardon Jashari",
        75.9,
        "92,5%"
      ],
      [
        "Diogo Leite",
        75.7,
        "89,6%"
      ],
      [
        "Luis Milla",
        73.5,
        "92,2%"
      ]
    ]
  },
  {
    "title": "Tiri nello specchio",
    "columns": [
      "Ogni 90′",
      "Precisione"
    ],
    "rows": [
      [
        "Edon Zhegrova",
        2.7,
        "52,6%"
      ],
      [
        "Donyell Malen",
        2.7,
        "47,8%"
      ],
      [
        "Daniel Bîrligea",
        2.7,
        "42,9%"
      ],
      [
        "Ange-Yoan Bonny",
        2.6,
        "50,0%"
      ],
      [
        "David Romero",
        2,
        "62,5%"
      ],
      [
        "Nikola Krstović",
        1.9,
        "45,5%"
      ],
      [
        "Samuel Mbangula",
        1.8,
        "44,4%"
      ],
      [
        "Dany Mota",
        1.7,
        "53,8%"
      ],
      [
        "Marcus Thuram",
        1.7,
        "36,8%"
      ],
      [
        "Zakaria Aboukhlal",
        1.7,
        "30,0%"
      ]
    ]
  }
] as const;

const matchDistances = [
  {
    title: "Serie A · Confronto tra squadre",
    match: "Torino–Lecce · 7 novembre 2026 · 11ª giornata 2026/27 · 2 squadre su 20",
    rows: [
      ["Oumar Ngom", "Lecce", 12.676], ["Daniel Bragança", "Torino", 11.701],
      ["Rafik Belghali", "Torino", 11.454], ["Amar Fatah", "Lecce", 11.276],
      ["Pietro Comuzzo", "Torino", 11.222], ["Giovanni Simeone", "Torino", 11.151],
      ["Danilo Veiga", "Lecce", 11.134], ["Youssef Maleh", "Lecce", 11.064],
      ["Saúl Coco", "Torino", 10.789], ["Antonino Gallo", "Lecce", 10.703],
    ],
  },
] as const;

export default function LeagueExtraStats() {
  return <section className="space-y-3" aria-labelledby="league-extra-stats">
    <h2 id="league-extra-stats" className="text-3xl">Disciplina, passaggi e tiri</h2>
    <div className="grid gap-3 md:grid-cols-2">
      {rankings.map(({ title, columns, rows }) => <div key={title} className="ac1899-box p-3 sm:p-4">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="mb-2 text-left text-xl font-bold">{title}</caption>
          <thead className="bg-gray-100"><tr><th scope="col" className="p-2">Giocatore</th>{columns.map(column =>
            <th key={column} scope="col" className="p-2 text-right">{column}</th>
          )}</tr></thead>
          <tbody>{rows.map(([name, primary, secondary]) => <tr key={name} className="border-b border-gray-100">
            <th scope="row" className="p-2 font-medium">{name}</th>
            <td className="p-2 text-right">{primary.toLocaleString("it-IT")}</td>
            <td className="p-2 text-right">{secondary.toLocaleString("it-IT")}</td>
          </tr>)}</tbody>
        </table>
        <p className="mt-2 text-xs text-gray-600">FotMob · Serie A 2026/27 · rilevazione del 22 novembre 2026.</p>
      </div>)}
    </div>
    <div className="ac1899-box p-4">
      <h3 className="text-xl">Distanza percorsa · AC Milan</h3>
      <dl className="mt-2 flex flex-wrap gap-6">
        <div><dt>Media di squadra per partita</dt><dd className="text-2xl font-bold">118 km</dd></div>
        <div><dt>Totale in 11 giornate</dt><dd className="text-2xl font-bold">1.300 km</dd></div>
      </dl>
      <p className="mt-2 text-xs text-gray-600">Lega Serie A · dati di squadra fino alla 11ª giornata. Distanze della 12ª giornata in attesa di verifica.</p>
      <p className="mt-2 text-sm text-gray-700">I report ufficiali della Lega Serie A pubblicano i chilometri percorsi <strong>nella singola gara</strong> per i cinque giocatori che hanno corso di più per squadra. Per calcolare la media stagionale di ogni calciatore servono anche le distanze delle partite in cui è sceso in campo fuori da quella top 5. Quei dati non risultano disponibili nelle fonti che ho trovato, né per l’intera rosa del Milan né per tutta la Serie A.</p>
    </div>
    <div id="km-singola-gara">
      {matchDistances.map(({ title, match, rows }) => <div key={title} className="ac1899-box p-4">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="mb-2 text-left"><strong className="text-xl">{title}</strong><span className="block text-xs text-gray-600">{match}</span></caption>
          <thead className="bg-gray-100"><tr><th scope="col" className="p-2">Giocatore</th><th scope="col" className="p-2">Squadra</th><th scope="col" className="p-2 text-right">Km in gara</th></tr></thead>
          <tbody>{rows.map(([name, team, km]) => <tr key={name} className="border-b border-gray-100">
            <th scope="row" className="p-2 font-medium">{name}</th><td className="p-2">{team}</td>
            <td className="p-2 text-right">{km.toLocaleString("it-IT", { minimumFractionDigits: 3 })}</td>
          </tr>)}</tbody>
        </table>
        <p className="mt-2 text-xs text-gray-600">Fonte: report gara della Lega Serie A.</p>
      </div>)}
    </div>
  </section>;
}
