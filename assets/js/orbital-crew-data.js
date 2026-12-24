/* People in space. One list for the overview and the crew page: update it here after every launch or landing.
   launch = start of the current flight (UTC), prior = seconds spent in space on earlier flights.
   Checked 24 Dec 2026: NASA (Crew-13 launch 1 Oct, Crew-12 splashdown 8 Oct), Xinhua/People's Daily (Shenzhou 24, 25 Nov; Shenzhou 23 landing 30 Nov). */
window.ORBITAL_CREW = {
  asOf: "2026-12-24",
  missions: [
    { id: "crew13", station: "ISS", name: "SpaceX Crew-13", launch: "2026-10-01T15:10:06Z", members: [
      { name: "Jessica Watkins", agency: "NASA", country: "USA", image: "", profile: "https://www.nasa.gov/humans-in-space/astronauts/", prior: 14734920 },
      { name: "Luke Delaney", agency: "NASA", country: "USA", image: "", profile: "https://www.nasa.gov/humans-in-space/astronauts/", prior: 0 },
      { name: "Joshua Kutryk", agency: "CSA", country: "Canada", image: "", profile: "https://www.asc-csa.gc.ca/eng/astronauts/", prior: 0 },
      { name: "Sergey Teteryatnikov", aliases: ["Sergei Teteryatnikov"], agency: "Roscosmos", country: "Russia", image: "", profile: "https://www.gctc.ru/", prior: 0 }
    ] },
    { id: "soyuz29", station: "ISS", name: "Soyuz MS-29", launch: "2026-07-14T14:47:43Z", members: [
      { name: "Pyotr Dubrov", agency: "Roscosmos", country: "Russia", image: "/assets/images/orbital-crew/pyotr-dubrov.webp", profile: "https://www.gctc.ru/main.php?id=1704", prior: 30696928 },
      { name: "Anna Kikina", agency: "Roscosmos", country: "Russia", image: "/assets/images/orbital-crew/anna-kikina.webp", profile: "https://www.gctc.ru/main.php?id=1710", prior: 13600891 },
      { name: "Anil Menon", agency: "NASA", country: "USA", image: "/assets/images/orbital-crew/anil-menon.webp", profile: "https://www.nasa.gov/people/nasa-astronaut-anil-menon/", prior: 0 }
    ] },
    { id: "shenzhou24", station: "Tiangong", name: "Shenzhou 24", launch: "2026-11-25T00:18:52Z", members: [
      { name: "Tang Hongbo", agency: "CMSA", country: "China", image: "", profile: "https://www.cmse.gov.cn/", prior: 24105600 },
      { name: "Wu Yi", agency: "CMSA", country: "China", image: "", profile: "https://www.cmse.gov.cn/", prior: 0 },
      /* flew up on Shenzhou 23 and stayed for a year-long mission */
      { name: "Zhu Yangzhu", aliases: ["Zhu Yang-zhu"], agency: "CMSA", country: "China", image: "", profile: "https://www.cmse.gov.cn/", prior: 13303866, launch: "2026-05-24T15:08:39Z" }
    ] }
  ]
};
