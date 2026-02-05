import { AlgoliaHit, Vector } from "../types";

const APP_ID = process.env.APP_ID;
const API_KEY = process.env.API_KEY;
const INDEX_NAME = process.env.INDEX_NAME;

/**
 * Maps items to the new 12-dimensional vector based on Grays.com marketplace characteristics.
 */
const getSyntheticVector = (item: any): Vector => {
  const title = (item.ObjectTitle || "").toLowerCase();
  const cat = (item.Category || "").toLowerCase();
  const desc = (item.SALE_SHRT_DESC || "").toLowerCase();
  const text = `${title} ${cat} ${desc}`;

  const vector: Vector = {
    utilitarian: 0.1,
    durability: 0.1,
    statusSignaling: 0.1,
    affordability: 0.1,
    novelty: 0.1,
    trendiness: 0.1,
    playfulness: 0.1,
    giftingPotential: 0.1,
    recreation: 0.1,
    brandRecognition: 0.1,
    collectibility: 0.1,
    professionalGrade: 0.1,
  };

  // Utilitarian / Professional Grade (Machinery, Trucks, Industrial)
  if (
    text.includes("truck") ||
    text.includes("van") ||
    text.includes("ute") ||
    text.includes("tractor") ||
    text.includes("forklift")
  ) {
    vector.utilitarian += 0.7;
    vector.professionalGrade += 0.5;
    vector.durability += 0.4;
  }
  if (
    text.includes("industrial") ||
    text.includes("commercial") ||
    text.includes("3-phase") ||
    text.includes("generator")
  ) {
    vector.professionalGrade += 0.8;
    vector.utilitarian += 0.5;
  }

  // Durability (Toyota, CAT, Heavy Duty, Steel)
  if (
    text.includes("toyota") ||
    text.includes("caterpillar") ||
    text.includes("cat ") ||
    text.includes("heavy duty") ||
    text.includes("diesel")
  ) {
    vector.durability += 0.7;
    vector.brandRecognition += 0.4;
  }

  // Status Signaling / Luxury (Jewelry, Watches, BMW, Mercedes, High-end Wine)
  if (
    text.includes("rolex") ||
    text.includes("diamond") ||
    text.includes("gold") ||
    text.includes("bmw") ||
    text.includes("mercedes") ||
    text.includes("audi")
  ) {
    vector.statusSignaling += 0.8;
    vector.brandRecognition += 0.6;
  }
  if (
    text.includes("penfolds") ||
    text.includes("grange") ||
    text.includes("vintage") ||
    text.includes("fine wine")
  ) {
    vector.statusSignaling += 0.6;
    vector.collectibility += 0.7;
  }

  // Affordability (No Reserve, Clearout, Small Goods)
  if (
    text.includes("no reserve") ||
    text.includes("liquidation") ||
    text.includes("clearance") ||
    text.includes("small goods")
  ) {
    vector.affordability += 0.7;
  }

  // Novelty / Trendiness (Tech, Latest Gadgets)
  if (
    text.includes("apple") ||
    text.includes("samsung") ||
    text.includes("smart") ||
    text.includes("digital") ||
    text.includes("latest")
  ) {
    vector.trendiness += 0.7;
    vector.novelty += 0.4;
  }

  // Playfulness / Recreation (Jet Skis, Boats, Sports Cars, Wine)
  if (
    text.includes("boat") ||
    text.includes("jet ski") ||
    text.includes("caravan") ||
    text.includes("sports car") ||
    text.includes("convertible")
  ) {
    vector.recreation += 0.8;
    vector.playfulness += 0.5;
  }
  if (
    text.includes("wine") ||
    text.includes("beer") ||
    text.includes("spirit")
  ) {
    vector.recreation += 0.4;
    vector.playfulness += 0.4;
    vector.giftingPotential += 0.5;
  }

  // Brand Recognition (Major Manufacturers)
  const famousBrands = [
    "apple",
    "samsung",
    "toyota",
    "ford",
    "holden",
    "bosch",
    "makita",
    "sony",
    "panasonic",
  ];
  if (famousBrands.some((brand) => text.includes(brand))) {
    vector.brandRecognition += 0.6;
  }

  // Gifting Potential (Small electronics, jewelry, wine sets)
  if (
    text.includes("gift") ||
    text.includes("boxed") ||
    text.includes("jewelry") ||
    text.includes("watch")
  ) {
    vector.giftingPotential += 0.6;
  }

  // Normalize and add randomness for variety
  Object.keys(vector).forEach((key) => {
    const k = key as keyof Vector;
    vector[k] = Math.max(0, Math.min(1, vector[k] + Math.random() * 0.2));
  });

  return vector;
};

export const fetchAlgoliaHits = async (
  page: number = 0,
  hitsPerPage: number = 10
): Promise<AlgoliaHit[]> => {
  const url = `https://${APP_ID}-dsn.algolia.net/1/indexes/${INDEX_NAME}/query`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "X-Algolia-API-Key": API_KEY,
        "X-Algolia-Application-Id": APP_ID,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        params: `page=${page}&hitsPerPage=${hitsPerPage}&query=&filters=(ObjectType:LOT OR ObjectType:RETAIL)`,
      }),
    });

    if (!response.ok) throw new Error(`Algolia error: ${response.statusText}`);

    const data = await response.json();

    return data.hits.map((hit: any) => {
      let imageList: string[] = [];
      if (Array.isArray(hit.ImageURLS)) imageList = hit.ImageURLS;
      else if (typeof hit.ImageURLS === "string") imageList = [hit.ImageURLS];
      else if (hit.ImageUrl || hit.ImageURL || hit.image)
        imageList = [hit.ImageUrl || hit.ImageURL || hit.image];

      if (imageList.length === 0) {
        imageList = [
          `https://picsum.photos/seed/${hit.objectID || hit.LOT_ID}/600/800`,
        ];
      }

      const objectID =
        hit.objectID ||
        hit.LOT_ID?.toString() ||
        Math.random().toString(36).substr(2, 9);

      // Use ITEM_URL or ItemUrl from hit if available, otherwise fallback to standard lot pattern
      let itemUrl = "";
      const rawUrlSuffix = hit.ITEM_URL || hit.ItemUrl || hit.itemUrl;

      if (rawUrlSuffix) {
        // If it's already a full URL, use it. Otherwise, append to origin.
        if (rawUrlSuffix.startsWith("http")) {
          itemUrl = rawUrlSuffix;
        } else {
          itemUrl = `https://www.grays.com${
            rawUrlSuffix.startsWith("/") ? "" : "/"
          }${rawUrlSuffix}`;
        }
      } else {
        const lotId = hit.LOT_ID || objectID;
        itemUrl = `https://www.grays.com/lot/0/${lotId}`;
      }

      return {
        objectID,
        ObjectTitle: hit.ObjectTitle || hit.SALE_SHRT_DESC || "Untitled Item",
        SALE_SHRT_DESC:
          hit.SALE_SHRT_DESC || hit.ObjectTitle || "No description",
        ImageURLS: imageList,
        Category: hit.Category || "Miscellaneous",
        ObjectPrice: parseFloat(hit.ObjectPrice) || 0,
        SaleState: hit.SaleState || "",
        SaleSuburb: hit.SaleSuburb || "",
        url: itemUrl,
        vector: getSyntheticVector(hit),
      };
    });
  } catch (error) {
    console.error("Search failed:", error);
    return [];
  }
};
