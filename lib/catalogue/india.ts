// Cars sold new in India since the 1980s, for the make, model and variant pickers.
//
// Hand-curated for the Indian market: global datasets (built from European, US and other registers)
// miss most Indian nameplates (Maruti Suzuki, Tata, Mahindra, Force) and every Indian trim name.
// Years are the model's years on sale in India and are approximate; they help people find the right
// model and are never used to reject an entry. Variants are the trim names on the badge or the
// brochure, across generations, not a full price list. Anything not here can still be typed in.
//
// To add a car: append it to its make (or add the make), keep names as they are badged, and run
// `npm test` (lib/catalogue/catalogue.test.ts checks the shape).
import type { Fuel, Transmission } from "@/lib/cars";

export type Body = "hatchback" | "sedan" | "suv" | "muv" | "van" | "pickup" | "coupe" | "convertible";

export type CatalogueModel = {
  name: string;
  /** First and last model year on sale in India; `to: null` means still on sale. */
  from: number;
  to: number | null;
  body: Body;
  fuels: readonly Fuel[];
  transmissions: readonly Transmission[];
  /** Trim names, lowest to highest. Empty when trims vary too much to list (most luxury cars). */
  variants: readonly string[];
  /** Other names for the same car on RCs and in ads ("Swift Dzire", "Wagon-R"). */
  aliases?: readonly string[];
};

export type CatalogueMake = {
  name: string;
  /** Other spellings and the maker names RCs carry ("MARUTI UDYOG LTD"). */
  aliases: readonly string[];
  models: readonly CatalogueModel[];
};

const P = "petrol";
const D = "diesel";
const PC = "petrol_cng";
const E = "electric";
const H = "hybrid";
const M = "manual";
const A = "automatic";

type Row = [name: string, from: number, to: number | null, body: Body, fuels: Fuel[], transmissions: Transmission[], variants?: string[], aliases?: string[]];

function models(rows: Row[]): CatalogueModel[] {
  return rows.map(([name, from, to, body, fuels, transmissions, variants = [], aliases]) => ({
    name,
    from,
    to,
    body,
    fuels,
    transmissions,
    variants,
    ...(aliases ? { aliases } : {}),
  }));
}

// Trim ladders shared by several models.
const MARUTI_ARENA = ["LXI", "VXI", "ZXI", "ZXI Plus", "LDI", "VDI", "ZDI", "ZDI Plus"];
const MARUTI_NEXA = ["Sigma", "Delta", "Delta Plus", "Zeta", "Zeta Plus", "Alpha", "Alpha Plus"];
const HYUNDAI_OLD = ["D-Lite", "Era", "Magna", "Sportz", "Asta", "Asta (O)"];
const HYUNDAI_NEW = ["E", "EX", "S", "S (O)", "SX", "SX (O)", "SX Tech"];
const TATA_OLD = ["XE", "XM", "XMA", "XT", "XZ", "XZ Plus", "XZA Plus"];
const TATA_PERSONA = ["Smart", "Pure", "Adventure", "Creative", "Accomplished", "Fearless", "Empowered"];
const KIA = ["HTE", "HTE (O)", "HTK", "HTK Plus", "HTX", "HTX Plus", "GTX", "GTX Plus", "X-Line"];
const TOYOTA_SMALL = ["E", "S", "S Plus", "G", "V"];
const HONDA = ["E", "S", "SV", "V", "VX", "ZX"];
const MG = ["Style", "Super", "Smart", "Shine", "Sharp", "Sharp Pro", "Savvy", "Select Pro"];
const RENAULT = ["RXE", "RXL", "RXT", "RXT (O)", "RXZ", "Climber"];
const NISSAN_OLD = ["XE", "XL", "XV", "XV Premium"];
const SKODA_INDIA = ["Active", "Ambition", "Style", "Classic", "Signature", "Signature Plus", "Prestige", "Monte Carlo"];
const VW_OLD = ["Trendline", "Comfortline", "Highline", "Highline Plus", "GT"];
const VW_NEW = ["Comfortline", "Highline", "Topline", "GT", "GT Plus"];
const FORD = ["Ambiente", "Trend", "Trend Plus", "Titanium", "Titanium Plus"];
const CHEVROLET = ["Base", "LS", "LT", "LTZ"];

/** In rough order of how many used cars of each make are on Indian roads. */
export const CATALOGUE: readonly CatalogueMake[] = [
  {
    name: "Maruti Suzuki",
    aliases: ["Maruti", "Maruti Udyog", "Suzuki"],
    models: models([
      ["800", 1983, 2014, "hatchback", [P, PC], [M], ["Std", "AC", "DX", "Duo"], ["Maruti 800"]],
      ["Alto", 2000, 2012, "hatchback", [P, PC], [M], ["Std", "LX", "LXI"]],
      ["Alto 800", 2012, 2023, "hatchback", [P, PC], [M], ["Std", "LX", "LXI", "VXI"]],
      ["Alto K10", 2010, null, "hatchback", [P, PC], [M, A], ["Std", "LXI", "VXI", "VXI Plus"]],
      ["Omni", 1984, 2019, "van", [P, PC], [M], ["5 Seater", "8 Seater", "Cargo"]],
      ["Gypsy", 1985, 2018, "suv", [P], [M], ["King ST", "King HT"]],
      ["Esteem", 1994, 2008, "sedan", [P, D], [M], ["LX", "LXI", "VXI", "D"]],
      ["Zen", 1993, 2006, "hatchback", [P], [M, A], ["LX", "LXI", "VX", "VXI"]],
      ["Zen Estilo", 2006, 2013, "hatchback", [P, PC], [M], ["LX", "LXI", "VXI"], ["Estilo"]],
      ["Wagon R", 1999, null, "hatchback", [P, PC], [M, A], ["LX", "LXI", "VXI", "ZXI", "ZXI Plus"], ["WagonR", "Wagon-R"]],
      ["Versa", 2001, 2010, "van", [P], [M], ["DX", "DX2"]],
      ["Baleno Sedan", 1999, 2007, "sedan", [P], [M], ["LXI", "VXI"]],
      ["Baleno", 2015, null, "hatchback", [P, PC, D], [M, A], ["Sigma", "Delta", "Zeta", "Alpha"]],
      ["Swift", 2005, null, "hatchback", [P, PC, D], [M, A], MARUTI_ARENA],
      ["Dzire", 2008, null, "sedan", [P, PC, D], [M, A], MARUTI_ARENA, ["Swift Dzire", "DZire"]],
      ["SX4", 2007, 2014, "sedan", [P, PC, D], [M, A], ["VXI", "ZXI", "VDI", "ZDI"]],
      ["A-Star", 2008, 2014, "hatchback", [P], [M, A], ["LXI", "VXI", "ZXI"], ["AStar"]],
      ["Ritz", 2009, 2017, "hatchback", [P, D], [M, A], ["LXI", "VXI", "ZXI", "LDI", "VDI", "ZDI"]],
      ["Eeco", 2010, null, "van", [P, PC], [M], ["5 Seater", "7 Seater", "Cargo", "Tour"]],
      ["Kizashi", 2011, 2013, "sedan", [P], [M, A]],
      ["Ertiga", 2012, null, "muv", [P, PC, D], [M, A], MARUTI_ARENA],
      ["Stingray", 2013, 2019, "hatchback", [P], [M, A], ["LXI", "VXI", "VXI (O)"]],
      ["Celerio", 2014, null, "hatchback", [P, PC, D], [M, A], ["LXI", "VXI", "ZXI", "ZXI Plus"]],
      ["Ciaz", 2014, 2025, "sedan", [P, H, D], [M, A], ["VXI", "ZXI", "Sigma", "Delta", "Zeta", "Alpha"]],
      ["S-Cross", 2015, 2022, "suv", [D, H], [M, A], ["Sigma", "Delta", "Zeta", "Alpha"], ["SCross"]],
      ["Brezza", 2016, null, "suv", [P, PC, D], [M, A], MARUTI_ARENA, ["Vitara Brezza"]],
      ["Ignis", 2017, null, "hatchback", [P], [M, A], ["Sigma", "Delta", "Zeta", "Alpha"]],
      ["Celerio X", 2017, 2021, "hatchback", [P], [M, A], ["VXI", "ZXI"]],
      ["S-Presso", 2019, null, "hatchback", [P, PC], [M, A], ["Std", "LXI", "VXI", "VXI Plus"], ["SPresso"]],
      ["XL6", 2019, null, "muv", [P, PC], [M, A], ["Zeta", "Alpha", "Alpha Plus"]],
      ["Grand Vitara", 2022, null, "suv", [P, PC, H], [M, A], MARUTI_NEXA],
      ["Fronx", 2023, null, "suv", [P, PC], [M, A], MARUTI_NEXA],
      ["Jimny", 2023, null, "suv", [P], [M, A], ["Zeta", "Alpha"]],
      ["Invicto", 2023, null, "muv", [H], [A], ["Zeta Plus", "Alpha Plus"]],
      ["Victoris", 2025, null, "suv", [P, PC, H], [M, A], ["LXI", "VXI", "ZXI", "ZXI Plus"]],
      ["e Vitara", 2025, null, "suv", [E], [A], ["Delta", "Zeta", "Alpha"], ["eVitara"]],
    ]),
  },
  {
    name: "Hyundai",
    aliases: ["Hyundai Motor"],
    models: models([
      ["Santro", 1998, 2022, "hatchback", [P, PC], [M, A], ["D-Lite", "Era", "Magna", "Sportz", "Asta", "GLS", "GLE"], ["Santro Xing"]],
      ["Accent", 1999, 2013, "sedan", [P, PC, D], [M], ["GLE", "GLS", "Executive", "Viva", "CRDi"]],
      ["Sonata", 2001, 2015, "sedan", [P, D], [M, A]],
      ["Getz", 2004, 2010, "hatchback", [P, D], [M], ["GLE", "GLS", "GVS", "Prime"], ["Getz Prime"]],
      ["Tucson", 2005, null, "suv", [P, D], [M, A], ["GL", "GLS", "Platinum", "Signature"]],
      ["Verna", 2006, null, "sedan", [P, D], [M, A], ["E", "EX", "S", "S (O)", "SX", "SX (O)"], ["Fluidic Verna"]],
      ["i10", 2007, 2017, "hatchback", [P, PC], [M, A], HYUNDAI_OLD],
      ["i20", 2008, null, "hatchback", [P, D], [M, A], HYUNDAI_OLD, ["Elite i20", "i20 Elite", "i20 Active"]],
      ["Santa Fe", 2010, 2017, "suv", [D], [M, A]],
      ["Eon", 2011, 2019, "hatchback", [P], [M], ["D-Lite", "D-Lite Plus", "Era Plus", "Magna Plus", "Sportz"]],
      ["Elantra", 2004, 2022, "sedan", [P, D], [M, A], ["S", "SX", "SX (O)"]],
      ["Grand i10", 2013, 2020, "hatchback", [P, PC, D], [M, A], HYUNDAI_OLD],
      ["Xcent", 2014, 2020, "sedan", [P, PC, D], [M, A], ["E", "S", "SX", "SX (O)"]],
      ["Creta", 2015, null, "suv", [P, D], [M, A], HYUNDAI_NEW],
      ["Venue", 2019, null, "suv", [P, D], [M, A], HYUNDAI_NEW],
      ["Grand i10 Nios", 2019, null, "hatchback", [P, PC, D], [M, A], ["Era", "Magna", "Sportz", "Asta"], ["Nios"]],
      ["Kona Electric", 2019, 2024, "suv", [E], [A], ["Premium"], ["Kona"]],
      ["Aura", 2020, null, "sedan", [P, PC, D], [M, A], ["E", "S", "SX", "SX (O)"]],
      ["Alcazar", 2021, null, "suv", [P, D], [M, A], ["Executive", "Prestige", "Platinum", "Signature"]],
      ["Exter", 2023, null, "suv", [P, PC], [M, A], ["EX", "S", "S Plus", "SX", "SX (O)", "SX (O) Connect"]],
      ["Ioniq 5", 2023, null, "suv", [E], [A]],
      ["Creta Electric", 2025, null, "suv", [E], [A], ["Executive", "Smart", "Premium", "Excellence"]],
    ]),
  },
  {
    name: "Tata",
    aliases: ["Tata Motors", "Tata Motors Passenger Vehicles", "Telco"],
    models: models([
      ["Sierra", 1991, null, "suv", [P, D], [M, A]],
      ["Sumo", 1994, 2019, "muv", [D], [M], ["EX", "LX", "CX", "Gold", "Victa"], ["Sumo Gold", "Sumo Victa", "Sumo Grande"]],
      ["Safari", 1998, null, "suv", [D], [M, A], ["LX", "EX", "VX", ...TATA_OLD, ...TATA_PERSONA], ["Safari Storme", "Safari Dicor"]],
      ["Indica", 1998, 2018, "hatchback", [P, D], [M], ["DLE", "DLS", "DLX", "LS", "LX", "eV2", "Vista"], ["Indica Vista", "Indica V2"]],
      ["Indigo", 2002, 2018, "sedan", [P, D], [M], ["GLE", "GLS", "GLX", "LS", "LX", "CS", "eCS", "Marina"], ["Indigo CS", "Indigo eCS", "Indigo Marina"]],
      ["Nano", 2008, 2018, "hatchback", [P, PC], [M, A], ["Std", "CX", "LX", "XE", "XM", "XT", "XTA", "GenX"]],
      ["Manza", 2009, 2016, "sedan", [P, D], [M], ["Aqua", "Aura", "Elan"], ["Indigo Manza"]],
      ["Aria", 2010, 2017, "muv", [D], [M], ["Pure", "Pleasure", "Prestige", "Pride"]],
      ["Bolt", 2014, 2019, "hatchback", [P, D], [M], ["XE", "XM", "XMS", "XT"]],
      ["Zest", 2014, 2019, "sedan", [P, D], [M, A], ["XE", "XM", "XMS", "XT", "XMA"]],
      ["Hexa", 2017, 2020, "suv", [D], [M, A], ["XE", "XM", "XMA", "XT", "XTA"]],
      ["Tiago", 2016, null, "hatchback", [P, PC], [M, A], TATA_OLD],
      ["Tigor", 2017, null, "sedan", [P, PC], [M, A], TATA_OLD],
      ["Nexon", 2017, null, "suv", [P, PC, D], [M, A], [...TATA_OLD, ...TATA_PERSONA]],
      ["Harrier", 2019, null, "suv", [D], [M, A], [...TATA_OLD, ...TATA_PERSONA]],
      ["Tigor EV", 2019, null, "sedan", [E], [A], ["XE", "XM", "XZ Plus"]],
      ["Altroz", 2020, null, "hatchback", [P, PC, D], [M, A], ["XE", "XM", "XM Plus", "XT", "XZ", "XZ Plus", ...TATA_PERSONA]],
      ["Nexon EV", 2020, null, "suv", [E], [A], ["XM", "XZ Plus", "XZ Plus Lux", ...TATA_PERSONA]],
      ["Punch", 2021, null, "suv", [P, PC], [M, A], ["Pure", "Adventure", "Accomplished", "Creative"]],
      ["Tiago EV", 2022, null, "hatchback", [E], [A], ["XE", "XT", "XZ Plus", "XZ Plus Tech Lux"]],
      ["Punch EV", 2024, null, "suv", [E], [A], ["Smart", "Adventure", "Empowered", "Empowered Plus"]],
      ["Curvv", 2024, null, "suv", [P, D], [M, A], TATA_PERSONA],
      ["Curvv EV", 2024, null, "suv", [E], [A], ["Creative", "Accomplished", "Empowered"]],
      ["Harrier EV", 2025, null, "suv", [E], [A], ["Adventure", "Fearless", "Empowered"]],
    ]),
  },
  {
    name: "Mahindra",
    aliases: ["Mahindra & Mahindra", "Mahindra and Mahindra", "M&M"],
    models: models([
      ["Bolero", 2000, null, "suv", [D], [M], ["DI", "SLE", "SLX", "ZLX", "Plus", "B4", "B6", "B6 (O)", "Power Plus"], ["Bolero Power Plus"]],
      ["Scorpio", 2002, null, "suv", [D, P], [M, A], ["DX", "LX", "SLE", "SLX", "VLX", "S2", "S4", "S5", "S6", "S7", "S8", "S10", "S11"], ["Scorpio Classic"]],
      ["Logan", 2007, 2011, "sedan", [P, D], [M], ["GLE", "GLX", "DLE", "DLS", "DLX"], ["Mahindra Renault Logan"]],
      ["Xylo", 2009, 2019, "muv", [D], [M], ["D2", "D4", "E2", "E4", "E8", "E9", "H4", "H8", "H9"]],
      ["Thar", 2010, null, "suv", [D, P], [M, A], ["DI", "CRDe", "AX", "AX (O)", "LX"]],
      ["XUV500", 2011, 2021, "suv", [D, P], [M, A], ["W4", "W5", "W6", "W7", "W8", "W9", "W10", "W11"], ["XUV 500"]],
      ["Verito", 2011, 2019, "sedan", [P, D], [M], ["D2", "D4", "D6", "G4"], ["Verito Vibe"]],
      ["Quanto", 2012, 2016, "suv", [D], [M], ["C2", "C4", "C6", "C8"]],
      ["e2o", 2013, 2019, "hatchback", [E], [A], ["T2", "T4", "T6", "P2", "P4", "P6"], ["e2o Plus"]],
      ["TUV300", 2015, 2020, "suv", [D], [M, A], ["T4", "T4 Plus", "T6", "T6 Plus", "T8", "T10"], ["TUV 300", "TUV300 Plus"]],
      ["KUV100", 2016, 2021, "hatchback", [P, D], [M], ["K2", "K2 Plus", "K4", "K4 Plus", "K6", "K6 Plus", "K8"], ["KUV100 NXT", "KUV 100"]],
      ["NuvoSport", 2016, 2018, "suv", [D], [M, A], ["N4", "N6", "N8", "N8 AMT"]],
      ["Marazzo", 2018, 2024, "muv", [D], [M], ["M2", "M4", "M4 Plus", "M6", "M6 Plus", "M8"]],
      ["Alturas G4", 2018, 2022, "suv", [D], [A], ["4x2", "4x4"], ["Alturas"]],
      ["XUV300", 2019, 2024, "suv", [P, D], [M, A], ["W2", "W4", "W6", "W8", "W8 (O)"], ["XUV 300"]],
      ["Thar Roxx", 2024, null, "suv", [P, D], [M, A], ["MX1", "MX3", "MX5", "AX3L", "AX5L", "AX7L"]],
      ["XUV700", 2021, null, "suv", [P, D], [M, A], ["MX", "AX3", "AX5", "AX7", "AX7 L"], ["XUV 700"]],
      ["Bolero Neo", 2021, null, "suv", [D], [M], ["N4", "N8", "N10", "N10 (O)"]],
      ["Scorpio-N", 2022, null, "suv", [P, D], [M, A], ["Z2", "Z4", "Z6", "Z8", "Z8 Select", "Z8 L"], ["Scorpio N"]],
      ["XUV400", 2023, null, "suv", [E], [A], ["EC", "EC Pro", "EL", "EL Pro"], ["XUV400 EV", "XUV 400"]],
      ["XUV 3XO", 2024, null, "suv", [P, D], [M, A], ["MX1", "MX2", "MX2 Pro", "MX3", "MX3 Pro", "AX5", "AX5 L", "AX7", "AX7 L"], ["XUV3XO"]],
      ["BE 6", 2025, null, "suv", [E], [A], ["Pack One", "Pack Two", "Pack Three"], ["BE6"]],
      ["XEV 9e", 2025, null, "suv", [E], [A], ["Pack One", "Pack Two", "Pack Three"], ["XEV9e"]],
    ]),
  },
  {
    name: "Toyota",
    aliases: ["Toyota Kirloskar"],
    models: models([
      ["Qualis", 2000, 2005, "muv", [D, P], [M], ["FS", "FS B2", "FS B3", "GS", "GST"]],
      ["Camry", 2002, null, "sedan", [P, H], [M, A], ["Hybrid"]],
      ["Corolla", 2003, 2008, "sedan", [P], [M, A], ["J", "G", "H1", "H2", "H3", "H4"]],
      ["Innova", 2005, 2016, "muv", [D, P], [M, A], ["E", "G", "GX", "V", "VX", "Z", "ZX"]],
      ["Corolla Altis", 2008, 2020, "sedan", [P, D], [M, A], ["J", "G", "GL", "VL", "D-4D J", "D-4D G", "D-4D GL"], ["Altis"]],
      ["Fortuner", 2009, null, "suv", [D, P], [M, A], ["4x2", "4x4", "Legender", "GR-S", "Sigma 4"], ["Fortuner Legender"]],
      ["Land Cruiser Prado", 2004, null, "suv", [D], [A], ["VX", "VX-L"], ["Prado"]],
      ["Land Cruiser", 2009, null, "suv", [D], [A], ["LC 200", "LC 300", "ZX"], ["LC 200", "LC 300"]],
      ["Etios", 2010, 2020, "sedan", [P, D], [M], ["J", "G", "GD", "V", "VD", "VX", "VXD"]],
      ["Etios Liva", 2011, 2020, "hatchback", [P, D], [M], ["J", "G", "GD", "V", "VD", "VX", "VXD"], ["Liva"]],
      ["Etios Cross", 2014, 2020, "hatchback", [P, D], [M], ["G", "GD", "V", "VD", "VX", "VXD"]],
      ["Innova Crysta", 2016, null, "muv", [D, P], [M, A], ["G", "GX", "GX Plus", "VX", "ZX"], ["Crysta"]],
      ["Yaris", 2018, 2021, "sedan", [P], [M, A], ["J", "G", "V", "VX"]],
      ["Glanza", 2019, null, "hatchback", [P, PC], [M, A], TOYOTA_SMALL],
      ["Vellfire", 2020, null, "muv", [H], [A], ["Hi Grade", "VIP Executive Lounge"]],
      ["Urban Cruiser", 2020, 2022, "suv", [P], [M, A], ["Mid", "High", "Premium"]],
      ["Hilux", 2022, null, "pickup", [D], [M, A], ["Std", "High"]],
      ["Urban Cruiser Hyryder", 2022, null, "suv", [P, PC, H], [M, A], TOYOTA_SMALL, ["Hyryder"]],
      ["Innova Hycross", 2022, null, "muv", [P, H], [A], ["G", "GX", "GX (O)", "VX", "VX (O)", "ZX", "ZX (O)"], ["Hycross"]],
      ["Rumion", 2023, null, "muv", [P, PC], [M, A], ["S", "G", "V"]],
      ["Urban Cruiser Taisor", 2024, null, "suv", [P, PC], [M, A], TOYOTA_SMALL, ["Taisor"]],
    ]),
  },
  {
    name: "Honda",
    aliases: ["Honda Cars", "Honda Siel"],
    models: models([
      ["City", 1998, null, "sedan", [P, D, H], [M, A], [...HONDA, "e:HEV"], ["City ZX", "City e:HEV", "City Hybrid"]],
      ["Accord", 2001, 2021, "sedan", [P, H], [M, A], ["2.4", "3.5", "Hybrid"]],
      ["CR-V", 2003, 2020, "suv", [P, D], [M, A], ["2.0", "2.4", "AVN"], ["CRV"]],
      ["Civic", 2006, 2020, "sedan", [P, D], [M, A], ["V", "VX", "ZX"]],
      ["Jazz", 2009, 2020, "hatchback", [P, D], [M, A], ["E", "S", "SV", "V", "VX", "ZX"]],
      ["Brio", 2011, 2019, "hatchback", [P], [M, A], ["E", "S", "V", "VX"]],
      ["Amaze", 2013, null, "sedan", [P, D], [M, A], HONDA],
      ["Mobilio", 2014, 2017, "muv", [P, D], [M], ["E", "S", "V", "RS"]],
      ["BR-V", 2016, 2020, "suv", [P, D], [M, A], ["E", "S", "V", "VX"], ["BRV"]],
      ["WR-V", 2017, 2023, "suv", [P, D], [M], ["S", "SV", "V", "VX"], ["WRV"]],
      ["Elevate", 2023, null, "suv", [P], [M, A], ["SV", "V", "VX", "ZX"]],
    ]),
  },
  {
    name: "Kia",
    aliases: ["Kia Motors"],
    models: models([
      ["Seltos", 2019, null, "suv", [P, D], [M, A], KIA],
      ["Carnival", 2020, null, "muv", [D], [A], ["Premium", "Prestige", "Limousine", "Limousine Plus"]],
      ["Sonet", 2020, null, "suv", [P, D], [M, A], KIA],
      ["Carens", 2022, null, "muv", [P, D], [M, A], ["Premium", "Premium (O)", "Prestige", "Prestige Plus", "Luxury", "Luxury Plus", "X-Line"], ["Carens Clavis"]],
      ["EV6", 2022, null, "suv", [E], [A], ["GT Line"]],
      ["EV9", 2024, null, "suv", [E], [A], ["GT Line"]],
      ["Syros", 2025, null, "suv", [P, D], [M, A], ["HTK", "HTK (O)", "HTK Plus", "HTX", "HTX Plus"]],
    ]),
  },
  {
    name: "MG",
    aliases: ["MG Motor", "Morris Garages", "JSW MG"],
    models: models([
      ["Hector", 2019, null, "suv", [P, D, H], [M, A], MG],
      ["Hector Plus", 2020, null, "suv", [P, D], [M, A], MG],
      ["ZS EV", 2020, null, "suv", [E], [A], ["Excite", "Exclusive", "Executive", "Essence"], ["ZS"]],
      ["Gloster", 2020, null, "suv", [D], [A], ["Super", "Smart", "Sharp", "Savvy"]],
      ["Astor", 2021, null, "suv", [P], [M, A], MG],
      ["Comet EV", 2023, null, "hatchback", [E], [A], ["Pace", "Play", "Plush", "Executive", "Excite", "Exclusive"], ["Comet"]],
      ["Windsor EV", 2024, null, "muv", [E], [A], ["Excite", "Exclusive", "Essence"], ["Windsor"]],
    ]),
  },
  {
    name: "Renault",
    aliases: ["Renault India"],
    models: models([
      ["Fluence", 2011, 2014, "sedan", [P, D], [M, A], ["E2", "E4"]],
      ["Koleos", 2011, 2016, "suv", [D], [M, A]],
      ["Pulse", 2012, 2017, "hatchback", [P, D], [M], ["RxE", "RxL", "RxZ"]],
      ["Scala", 2012, 2017, "sedan", [P, D], [M, A], ["RxE", "RxL", "RxZ"]],
      ["Duster", 2012, 2022, "suv", [P, D], [M, A], ["RxE", "RxL", "RxS", "RxZ"]],
      ["Lodgy", 2015, 2020, "muv", [D], [M], ["RxE", "RxL", "RxZ"]],
      ["Kwid", 2015, null, "hatchback", [P], [M, A], ["Std", ...RENAULT]],
      ["Captur", 2017, 2020, "suv", [P, D], [M], ["RXE", "RXL", "RXT", "Platine"]],
      ["Triber", 2019, null, "muv", [P], [M, A], RENAULT],
      ["Kiger", 2021, null, "suv", [P], [M, A], RENAULT],
    ]),
  },
  {
    name: "Nissan",
    aliases: ["Nissan Motor"],
    models: models([
      ["X-Trail", 2005, 2014, "suv", [D, H], [M, A], ["SLX", "LE"], ["XTrail"]],
      ["Teana", 2007, 2014, "sedan", [P], [A]],
      ["Micra", 2010, 2020, "hatchback", [P, D], [M, A], NISSAN_OLD, ["Micra Active"]],
      ["Sunny", 2011, 2020, "sedan", [P, D], [M, A], NISSAN_OLD],
      ["Evalia", 2012, 2016, "muv", [D], [M], ["XE", "XL", "XV"]],
      ["Terrano", 2013, 2020, "suv", [P, D], [M, A], NISSAN_OLD],
      ["Kicks", 2019, 2023, "suv", [P, D], [M, A], ["XL", "XV", "XV Premium"]],
      ["Magnite", 2020, null, "suv", [P], [M, A], ["XE", "XL", "XV", "XV Premium", "Visia", "Acenta", "N-Connecta", "Tekna", "Tekna Plus"]],
    ]),
  },
  {
    name: "Datsun",
    aliases: [],
    models: models([
      ["Go", 2014, 2022, "hatchback", [P], [M, A], ["D", "A", "T", "T (O)"]],
      ["Go Plus", 2015, 2022, "muv", [P], [M, A], ["D", "A", "T", "T (O)"], ["Go+"]],
      ["redi-GO", 2016, 2022, "hatchback", [P], [M, A], ["D", "A", "T", "T (O)"], ["Redi Go", "RediGo"]],
    ]),
  },
  {
    name: "Ford",
    aliases: ["Ford India"],
    models: models([
      ["Ikon", 1999, 2011, "sedan", [P, D], [M], ["1.3 Flair", "1.6 EXI", "1.4 TDCi"]],
      ["Endeavour", 2003, 2021, "suv", [D], [M, A], ["Trend", "Titanium", "Titanium Plus", "Sport"]],
      ["Fusion", 2004, 2010, "hatchback", [P, D], [M], ["1.4 TDCi", "1.6", "Plus"]],
      ["Fiesta", 2005, 2015, "sedan", [P, D], [M, A], ["Ambiente", "Trend", "Titanium", "Titanium Plus", "EXi", "ZXi"], ["Fiesta Classic", "Classic"]],
      ["Figo", 2010, 2021, "hatchback", [P, D], [M, A], FORD],
      ["EcoSport", 2013, 2021, "suv", [P, D], [M, A], [...FORD, "S"], ["Eco Sport"]],
      ["Aspire", 2015, 2021, "sedan", [P, D], [M, A], FORD, ["Figo Aspire"]],
      ["Freestyle", 2018, 2021, "hatchback", [P, D], [M], ["Ambiente", "Trend", "Titanium", "Flair"]],
    ]),
  },
  {
    name: "Chevrolet",
    aliases: ["General Motors", "GM"],
    models: models([
      ["Optra", 2003, 2013, "sedan", [P, D], [M, A], ["LS", "LT", "Magnum"], ["Optra Magnum"]],
      ["Tavera", 2004, 2017, "muv", [D], [M], ["B1", "B2", "B3", "LS", "LT", "Neo"], ["Tavera Neo"]],
      ["Aveo", 2006, 2012, "sedan", [P], [M], CHEVROLET, ["Aveo U-VA", "U-VA"]],
      ["Spark", 2007, 2017, "hatchback", [P, PC], [M], CHEVROLET],
      ["Captiva", 2008, 2016, "suv", [D], [M, A], ["LT", "LTZ"]],
      ["Cruze", 2009, 2017, "sedan", [D], [M, A], ["LT", "LTZ"]],
      ["Beat", 2010, 2017, "hatchback", [P, PC, D], [M], CHEVROLET],
      ["Sail", 2013, 2017, "sedan", [P, D], [M], CHEVROLET, ["Sail U-VA"]],
      ["Enjoy", 2013, 2017, "muv", [P, D], [M], CHEVROLET],
      ["Trailblazer", 2015, 2017, "suv", [D], [A], ["LTZ"]],
    ]),
  },
  {
    name: "Skoda",
    aliases: ["Škoda", "Skoda Auto"],
    models: models([
      ["Octavia", 2001, null, "sedan", [P, D], [M, A], ["Classic", "Ambiente", "Ambition", "Elegance", "Style", "L&K", "RS"]],
      ["Superb", 2004, null, "sedan", [P, D], [M, A], ["Ambition", "Elegance", "Style", "L&K", "Sportline"]],
      ["Laura", 2005, 2013, "sedan", [P, D], [M, A], ["Ambiente", "Elegance", "L&K"]],
      ["Fabia", 2008, 2014, "hatchback", [P, D], [M], ["Active", "Ambiente", "Elegance"]],
      ["Yeti", 2010, 2017, "suv", [D], [M, A], ["Active", "Ambition", "Elegance"]],
      ["Rapid", 2011, 2021, "sedan", [P, D], [M, A], ["Active", "Ambition", "Style", "Rider", "Onyx", "Monte Carlo"]],
      ["Kodiaq", 2017, null, "suv", [P, D], [A], ["Style", "Sportline", "L&K", "Scout"]],
      ["Kushaq", 2021, null, "suv", [P], [M, A], SKODA_INDIA],
      ["Slavia", 2022, null, "sedan", [P], [M, A], SKODA_INDIA],
      ["Kylaq", 2025, null, "suv", [P], [M, A], ["Classic", "Signature", "Signature Plus", "Prestige"]],
    ]),
  },
  {
    name: "Volkswagen",
    aliases: ["VW", "Volkswagen India"],
    models: models([
      ["Passat", 2007, 2021, "sedan", [P, D], [M, A], ["Trendline", "Comfortline", "Highline"]],
      ["Jetta", 2008, 2018, "sedan", [P, D], [M, A], ["Trendline", "Comfortline", "Highline"]],
      ["Polo", 2010, 2022, "hatchback", [P, D], [M, A], VW_OLD, ["Polo GT", "Cross Polo"]],
      ["Vento", 2010, 2022, "sedan", [P, D], [M, A], VW_OLD],
      ["Ameo", 2016, 2020, "sedan", [P, D], [M, A], ["Trendline", "Comfortline", "Highline", "Highline Plus"]],
      ["Tiguan", 2017, null, "suv", [P, D], [A], ["Comfortline", "Highline", "Elegance", "R-Line"], ["Tiguan Allspace"]],
      ["T-Roc", 2020, null, "suv", [P], [A], [], ["TRoc"]],
      ["Taigun", 2021, null, "suv", [P], [M, A], VW_NEW],
      ["Virtus", 2022, null, "sedan", [P], [M, A], VW_NEW],
    ]),
  },
  {
    name: "Fiat",
    aliases: ["Fiat India", "FCA"],
    models: models([
      ["Uno", 1997, 2003, "hatchback", [P, D], [M]],
      ["Palio", 2001, 2010, "hatchback", [P, D], [M], ["EL", "ELX", "EX", "Stile"], ["Palio Stile", "Palio NV"]],
      ["Siena", 1999, 2006, "sedan", [P, D], [M], ["EL", "ELX", "EX"]],
      ["Petra", 2004, 2007, "sedan", [P, D], [M], ["ELX"]],
      ["Linea", 2009, 2019, "sedan", [P, D], [M], ["Active", "Dynamic", "Emotion", "T-Jet"]],
      ["Punto", 2009, 2019, "hatchback", [P, D], [M], ["Active", "Dynamic", "Emotion", "Sport"], ["Grande Punto", "Punto Evo", "Punto Avventura", "Avventura"]],
    ]),
  },
  {
    name: "Jeep",
    aliases: [],
    models: models([
      ["Wrangler", 2016, null, "suv", [P], [A], ["Unlimited", "Rubicon"]],
      ["Compass", 2017, null, "suv", [P, D], [M, A], ["Sport", "Longitude", "Longitude (O)", "Limited", "Limited (O)", "Model S", "Trailhawk"]],
      ["Grand Cherokee", 2016, null, "suv", [P, D], [A], ["Limited", "Summit"]],
      ["Meridian", 2022, null, "suv", [D], [M, A], ["Longitude", "Longitude Plus", "Limited", "Limited (O)", "Overland"]],
    ]),
  },
  {
    name: "Citroën",
    aliases: ["Citroen"],
    models: models([
      ["C5 Aircross", 2021, null, "suv", [D], [A], ["Feel", "Shine"]],
      ["C3", 2022, null, "hatchback", [P, PC], [M, A], ["Live", "Feel", "Shine"]],
      ["eC3", 2023, null, "hatchback", [E], [A], ["Live", "Feel", "Shine"]],
      ["C3 Aircross", 2023, null, "suv", [P], [M, A], ["You", "Plus", "Max"], ["Aircross"]],
      ["Basalt", 2024, null, "suv", [P], [M, A], ["You", "Plus", "Max"]],
    ]),
  },
  {
    name: "BYD",
    aliases: [],
    models: models([
      ["e6", 2021, 2024, "muv", [E], [A], [], ["eMAX 7", "e MAX 7"]],
      ["Atto 3", 2022, null, "suv", [E], [A], ["Dynamic", "Premium", "Superior"]],
      ["Seal", 2024, null, "sedan", [E], [A], ["Dynamic", "Premium", "Performance"]],
      ["Sealion 7", 2025, null, "suv", [E], [A], ["Premium", "Performance"]],
    ]),
  },
  {
    name: "Force",
    aliases: ["Force Motors", "Bajaj Tempo"],
    models: models([
      ["Trax", 1998, null, "suv", [D], [M], ["Cruiser", "Toofan", "Gurkha"], ["Trax Cruiser", "Trax Toofan"]],
      ["Traveller", 2005, null, "van", [D], [M], ["3350", "3700", "4020", "Monobus"]],
      ["One", 2011, 2017, "suv", [D], [M], ["EX", "SX"]],
      ["Gurkha", 2013, null, "suv", [D], [M], ["3 Door", "5 Door"]],
    ]),
  },
  {
    name: "Isuzu",
    aliases: ["Isuzu Motors"],
    models: models([
      ["MU-7", 2013, 2017, "suv", [D], [M, A], [], ["MU7"]],
      ["D-Max V-Cross", 2016, null, "pickup", [D], [M, A], ["Standard", "Z", "Z Prestige"], ["V-Cross", "D-Max"]],
      ["MU-X", 2017, null, "suv", [D], [A], ["4x2", "4x4"], ["MUX"]],
    ]),
  },
  {
    name: "Mitsubishi",
    aliases: ["Hindustan Mitsubishi"],
    models: models([
      ["Lancer", 1998, 2013, "sedan", [P, D], [M], ["GLXi", "SFXi", "LXd", "Cedia"], ["Cedia"]],
      ["Pajero", 2003, 2012, "suv", [D], [M], ["SFX", "GLX"], ["Pajero SFX"]],
      ["Outlander", 2008, 2021, "suv", [P], [A]],
      ["Pajero Sport", 2012, 2020, "suv", [D], [M, A], ["4x2", "4x4", "Select Plus"]],
    ]),
  },
  {
    name: "Hindustan Motors",
    aliases: ["Hindustan", "HM"],
    models: models([
      ["Ambassador", 1958, 2014, "sedan", [P, D], [M], ["Mark 4", "Nova", "Classic", "Grand", "Avigo", "Encore"]],
      ["Contessa", 1984, 2002, "sedan", [P, D], [M], ["Classic", "1.8 GL", "2.0 DSL"]],
    ]),
  },
  {
    name: "Premier",
    aliases: ["Premier Automobiles", "Premier Ltd"],
    models: models([
      ["Padmini", 1964, 2001, "sedan", [P, D], [M], ["S1", "Deluxe"]],
      ["118 NE", 1985, 2001, "sedan", [P, D], [M], [], ["118NE"]],
      ["Rio", 2009, 2018, "suv", [D], [M], ["DX", "GLX"]],
    ]),
  },

  // Luxury makes: trims and engine badges vary too much to list, so only models.
  {
    name: "Mercedes-Benz",
    aliases: ["Mercedes", "Mercedes Benz", "Daimler"],
    models: models([
      ["A-Class", 2013, null, "sedan", [P, D], [A], [], ["A-Class Limousine", "A Class"]],
      ["B-Class", 2012, 2019, "hatchback", [P, D], [A], [], ["B Class"]],
      ["C-Class", 1994, null, "sedan", [P, D], [A], [], ["C Class"]],
      ["CLA", 2015, 2021, "sedan", [P, D], [A]],
      ["E-Class", 1995, null, "sedan", [P, D, H], [A], [], ["E Class"]],
      ["S-Class", 1996, null, "sedan", [P, D], [A], [], ["S Class", "Maybach"]],
      ["GLA", 2014, null, "suv", [P, D], [A]],
      ["GLB", 2022, null, "suv", [P, D], [A]],
      ["GLC", 2016, null, "suv", [P, D], [A], [], ["GLC Coupe"]],
      ["GLE", 2004, null, "suv", [P, D], [A], [], ["ML", "M-Class", "GLE Coupe"]],
      ["GLS", 2006, null, "suv", [P, D], [A], [], ["GL", "GL-Class"]],
      ["G-Class", 2013, null, "suv", [P, D], [A], [], ["G Class", "G-Wagen"]],
      ["EQA", 2024, null, "suv", [E], [A]],
      ["EQB", 2022, null, "suv", [E], [A]],
      ["EQE", 2023, null, "suv", [E], [A]],
      ["EQS", 2022, null, "sedan", [E], [A]],
    ]),
  },
  {
    name: "BMW",
    aliases: ["Bayerische Motoren Werke"],
    models: models([
      ["2 Series Gran Coupe", 2021, null, "sedan", [P, D], [A], [], ["2 Series"]],
      ["3 Series", 2007, null, "sedan", [P, D], [A], [], ["3 Series Gran Limousine", "320d", "330i"]],
      ["3 Series GT", 2014, 2021, "sedan", [P, D], [A], [], ["3 GT"]],
      ["5 Series", 2007, null, "sedan", [P, D], [A], [], ["520d", "530i"]],
      ["6 Series GT", 2018, 2024, "sedan", [P, D], [A], [], ["6 GT"]],
      ["7 Series", 2007, null, "sedan", [P, D], [A]],
      ["X1", 2010, null, "suv", [P, D], [A]],
      ["X3", 2007, null, "suv", [P, D], [A]],
      ["X4", 2019, null, "suv", [P, D], [A]],
      ["X5", 2007, null, "suv", [P, D], [A]],
      ["X6", 2008, null, "suv", [P, D], [A]],
      ["X7", 2019, null, "suv", [P, D], [A]],
      ["Z4", 2009, null, "convertible", [P], [A]],
      ["i4", 2022, null, "sedan", [E], [A]],
      ["iX", 2021, null, "suv", [E], [A]],
      ["iX1", 2023, null, "suv", [E], [A]],
      ["i7", 2022, null, "sedan", [E], [A]],
    ]),
  },
  {
    name: "Audi",
    aliases: [],
    models: models([
      ["A3", 2014, 2020, "sedan", [P, D], [A]],
      ["A4", 2008, null, "sedan", [P, D], [A]],
      ["A6", 2008, null, "sedan", [P, D], [A]],
      ["A8", 2008, null, "sedan", [P, D], [A], [], ["A8 L"]],
      ["Q2", 2020, 2022, "suv", [P], [A]],
      ["Q3", 2012, null, "suv", [P, D], [A], [], ["Q3 Sportback"]],
      ["Q5", 2009, null, "suv", [P, D], [A]],
      ["Q7", 2006, null, "suv", [P, D], [A]],
      ["Q8", 2020, null, "suv", [P], [A]],
      ["e-tron", 2021, null, "suv", [E], [A], [], ["Q8 e-tron", "e-tron GT"]],
    ]),
  },
  {
    name: "Volvo",
    aliases: [],
    models: models([
      ["S60", 2010, null, "sedan", [P, D], [A]],
      ["S80", 2007, 2016, "sedan", [P, D], [A]],
      ["S90", 2016, null, "sedan", [P, D], [A]],
      ["XC40", 2018, null, "suv", [P, E], [A], [], ["XC40 Recharge", "EX40"]],
      ["XC60", 2009, null, "suv", [P, D], [A]],
      ["XC90", 2007, null, "suv", [P, D, H], [A]],
      ["C40 Recharge", 2023, null, "suv", [E], [A], [], ["C40", "EC40"]],
    ]),
  },
  {
    name: "Jaguar",
    aliases: [],
    models: models([
      ["XE", 2016, 2024, "sedan", [P, D], [A]],
      ["XF", 2009, 2024, "sedan", [P, D], [A]],
      ["XJ", 2010, 2020, "sedan", [P, D], [A], [], ["XJ L"]],
      ["F-Pace", 2016, null, "suv", [P, D], [A]],
      ["I-Pace", 2021, null, "suv", [E], [A]],
    ]),
  },
  {
    name: "Land Rover",
    aliases: ["Range Rover", "Jaguar Land Rover", "JLR"],
    models: models([
      ["Freelander 2", 2007, 2015, "suv", [D], [A], [], ["Freelander"]],
      ["Discovery", 2009, null, "suv", [P, D], [A]],
      ["Discovery Sport", 2015, null, "suv", [P, D], [A]],
      ["Defender", 2020, null, "suv", [P, D], [A]],
      ["Range Rover", 2009, null, "suv", [P, D], [A]],
      ["Range Rover Sport", 2009, null, "suv", [P, D], [A]],
      ["Range Rover Evoque", 2011, null, "suv", [P, D], [A], [], ["Evoque"]],
      ["Range Rover Velar", 2017, null, "suv", [P, D], [A], [], ["Velar"]],
    ]),
  },
  {
    name: "Mini",
    aliases: ["MINI"],
    models: models([
      ["Cooper", 2012, null, "hatchback", [P, E], [A], ["3 Door", "5 Door", "S", "SE", "JCW"], ["Cooper S", "Hatch"]],
      ["Cooper Convertible", 2013, null, "convertible", [P], [A]],
      ["Countryman", 2012, null, "suv", [P, D, E], [A]],
      ["Clubman", 2016, 2023, "hatchback", [P], [A]],
    ]),
  },
  {
    name: "Lexus",
    aliases: [],
    models: models([
      ["ES", 2017, null, "sedan", [H], [A], [], ["ES 300h"]],
      ["NX", 2018, null, "suv", [H], [A], [], ["NX 300h", "NX 350h"]],
      ["RX", 2017, null, "suv", [H], [A], [], ["RX 450h", "RX 350h"]],
      ["LX", 2017, null, "suv", [P, D], [A]],
      ["LM", 2024, null, "muv", [H], [A]],
    ]),
  },
  {
    name: "Porsche",
    aliases: [],
    models: models([
      ["911", 2004, null, "coupe", [P], [M, A]],
      ["Cayenne", 2004, null, "suv", [P, D, H], [A]],
      ["Panamera", 2010, null, "sedan", [P, D, H], [A]],
      ["Macan", 2014, null, "suv", [P, E], [A]],
      ["Taycan", 2021, null, "sedan", [E], [A]],
    ]),
  },
];
