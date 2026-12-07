/**
 * YEA LEATHER MANUFACTURING - PRODUCTS & COLLECTIONS DATA
 * Centralized catalog dataset for collection showcase and detail modal.
 * No prices, no numerical claims, no invented certifications.
 */

const COLLECTIONS_DATA = {
  handbags: {
    id: "handbags",
    num: "I",
    title: "Ladies' Handbags",
    desc: "Elegant, stylish, and functional handbags for different occasions.",
    category: "women",
    accent: "Full-Grain Highland Sheepskin & Bovine Hides",
    products: [
      {
        name: "The Entoto Structured Tote",
        material: "Genuine Highland Leather",
        detail: "Reinforced base, hand-burnished edges, interior zip compartment.",
        image: "assets/images/about-sunlit-tote-600.webp"
      },
      {
        name: "The Sheba Flap Shoulder Bag",
        material: "Full-Grain Bovine Leather",
        detail: "Curved architectural flap, antique gold hardware, dual strap options.",
        image: "assets/images/collection-handbag-bento-600.webp"
      },
      {
        name: "The Merkato Two-Tone Shoulder Tote",
        material: "Full-Grain Highland Bovine Leather",
        detail: "Dual-tone navy and saddle-brown construction, reinforced base studs, double rolled handles.",
        image: "assets/images/product-handbag-tote-twotone-600.webp"
      },
      {
        name: "The Bole Compact Crossbody",
        material: "Supple Ethiopian Leather",
        detail: "Minimalist profile with magnetic closure and soft suede lining.",
        image: "assets/images/product-handbag-crossbody-blue-600.webp"
      },
      {
        name: "The Addis Evening Clutch",
        material: "Hand-Finished Calf Leather",
        detail: "Slim envelope silhouette with discrete interior card slots.",
        image: "assets/images/about-lifestyle-hobo-600.webp"
      },
      {
        name: "The Sovereign Atelier Handbag",
        material: "Deep Espresso Calfskin",
        detail: "Structured haute-couture silhouette with antique brushed gold turnlock hardware.",
        image: "assets/images/hero-atelier-bag-600.webp"
      }
    ]
  },

  mens: {
    id: "mens",
    num: "II",
    title: "Men's Bags",
    desc: "Modern and practical leather bags designed for everyday and professional use.",
    category: "men",
    accent: "Heavy-Duty Full-Grain Leather & Solid Brass Hardware",
    products: [
      {
        name: "The Executive Document Briefcase",
        material: "Genuine Full-Grain Leather",
        detail: "Dual padded laptop compartments, luggage sleeve, removable strap.",
        image: "assets/images/product-mens-briefcase-600.webp"
      },
      {
        name: "The Highlands Weekender Duffle",
        material: "Heavy-Duty Bovine Hide",
        detail: "Generous travel volume, reinforced leather handles, antique gold zips.",
        image: "assets/images/cinematic-duffel-lounge-600.webp"
      },
      {
        name: "The Artisan Honey Travel Duffle",
        material: "Handcrafted Pull-Up Leather",
        detail: "Heritage brass zips, reinforced carrying handles, detachable shoulder strap.",
        image: "assets/images/product-mens-duffel-honey-600.webp"
      },
      {
        name: "The Addis Double-Buckle Messenger",
        material: "Espresso Pull-Up Bovine Leather",
        detail: "Dual brass buckle fastenings, quick-access exterior slip pocket, padded laptop divider.",
        image: "assets/images/collection-mens-briefcase-600.webp"
      },
      {
        name: "The Atelier Slim Folio",
        material: "Hand-Burnished Vegetable Leather",
        detail: "Minimalist legal document carrier with magnetic leather tab.",
        image: "assets/images/custom-order-folio-600.webp"
      }
    ]
  },

  shoes: {
    id: "shoes",
    num: "III",
    title: "Leather Shoes",
    desc: "Quality footwear combining comfort, durability, and contemporary style.",
    category: "men women",
    accent: "Goodyear-Welted Soles & Breathable Leather Insoles",
    products: [
      {
        name: "The Heritage Penny Loafer",
        material: "Full-Grain Calf Leather",
        detail: "Hand-stitched apron, stacked leather heel, glove-leather lining.",
        image: "assets/images/collection-shoes-bento-600.webp"
      },
      {
        name: "The Atelier Oxford Dress Shoe",
        material: "Full-Grain Bovine Leather",
        detail: "Closed-lacing silhouette, hand-dyed patina, Goodyear welt.",
        image: "assets/images/product-shoes-artisan-600.webp"
      },
      {
        name: "The Debre Zeit Goodyear-Welted Dress Shoe",
        material: "Hand-Burnished Cognac Calfskin",
        detail: "Hand-waxed cap-toe burnishing, channel-stitched leather sole, full glove-leather lining.",
        image: "assets/images/product-shoes-oxford-600.webp"
      },
      {
        name: "The Abyssinian Chelsea Boot",
        material: "Genuine Ethiopian Highland Leather",
        detail: "Elasticated side gussets, dual pull tabs, Vibram-reinforced sole.",
        image: "assets/images/product-shoes-chelsea-600.webp"
      }
    ]
  },

  belts: {
    id: "belts",
    num: "IV",
    title: "Leather Belts",
    desc: "Stylish and durable accessories for men and women.",
    category: "men women",
    accent: "Single-Piece Full-Grain Leather Straps & Solid Metal Buckles",
    products: [
      {
        name: "The Classic Dress Belt",
        material: "Full-Grain Espresso Leather",
        detail: "Tapered hand-burnished edge, antique gold framed buckle.",
        image: "assets/images/product-belts-dress-600.webp"
      },
      {
        name: "The Reversible Artisan Belt",
        material: "Genuine Espresso & Cognac Leather",
        detail: "Dual-tone rotating brass buckle with contrast saddle stitch.",
        image: "assets/images/product-belts-reversible-600.webp"
      },
      {
        name: "The Heritage Harness Casual Belt",
        material: "Heavy-Gauge Waxed Full-Grain Leather",
        detail: "Beveled edge, hand-waxed finish, solid antique brass buckle.",
        image: "assets/images/product-belts-harness-600.webp"
      },
      {
        name: "The Minimalist Waist Belt",
        material: "Supple Highland Honey Leather",
        detail: "Sleek contour silhouette with warm brass pin closure.",
        image: "assets/images/product-belts-waist-600.webp"
      }
    ]
  },

  custom: {
    id: "custom",
    num: "V",
    title: "Custom Leather Products",
    desc: "Special designs tailored to customer preferences and market demands.",
    category: "custom",
    accent: "Bespoke Pattern Drafting & Personalized Finishing",
    products: [
      {
        name: "Private Label Executive Suites",
        material: "Bespoke Leather Selection",
        detail: "Customized corporate desk sets, portfolios, and bespoke giftware.",
        image: "assets/images/product-handbag-executive-navy-600.webp"
      },
      {
        name: "One-of-a-Kind Atelier Commissions",
        material: "Client-Selected Genuine Hides",
        detail: "Individual pattern creation with personalized embossed initials.",
        image: "assets/images/product-custom-hobo-orange-600.webp"
      },
      {
        name: "Bespoke Travel & Hospitality Sets",
        material: "Full-Grain Highland Leather",
        detail: "Engineered specifically for boutique hotels and luxury travel suites.",
        image: "assets/images/custom-order-folio-600.webp"
      },
      {
        name: "Atelier Bespoke Luggage Suite",
        material: "Master-Selected Ethiopian Calfskin",
        detail: "Tailored to client dimensions with personalized engraved brass tag and custom linen interior.",
        image: "assets/images/hero-atelier-bag-600.webp"
      }
    ]
  }
};

// Export to window for vanilla JS access
if (typeof window !== 'undefined') {
  window.COLLECTIONS_DATA = COLLECTIONS_DATA;
}
