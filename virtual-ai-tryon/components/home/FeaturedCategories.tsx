// import Image from "next/image";
// import Link from "next/link";
// import { HiChevronRight } from "react-icons/hi";

// const categories = [
//   {
//     name: "Top",
//     image: "/images/Top.jpg",
//     value: "Tops",
//   },
//   {
//     name: "Bottom",
//     image: "/images/Bottom.jpg",
//     value: "Bottoms",
//   },
//   {
//     name: "Dress",
//     image: "/images/Dress.jpg",
//     value: "Dresses",
//   },
//   {
//     name: "Outerwear",
//     image: "/images/Outwear.jpg",
//     value: "Outerwear",
//   },
//   {
//     name: "Ethnic Wear",
//     image: "/images/Ethnicwear.jpg",
//     value: "Ethnic Wear",
//   },
// ];

// export default function FeaturedCategories() {
//   return (
//     <section
//       className="categories-section"
//       aria-labelledby="categories-heading"
//     >
//       <div className="categories-inner">
//         <div className="categories-header">
//           <div className="categories-heading-content">
//             <span className="categories-label">THE COLLECTION</span>

//             <h2 id="categories-heading">
//               Find Your
//               <span> Style.</span>
//             </h2>
//           </div>

//           <div className="categories-heading-side">
//             <p className="categories-description">
//               From everyday essentials to statement pieces, discover clothing
//               that feels like you.
//             </p>

//             {/* <Link href="/explore" className="categories-view-all">
//               Explore all collections
//               <span aria-hidden="true">↗</span>
//             </Link> */}
//           </div>
//         </div>

//         <div
//           className="categories-grid"
//           role="list"
//           aria-label="Featured clothing categories"
//         >
//           {categories.map((category) => (
//             <Link
//               key={category.value}
//               href={`/explore?category=${encodeURIComponent(category.value)}`}
//               className="category-card"
//               role="listitem"
//               aria-label={`Explore ${category.name} collection`}
//             >
//               <Image
//                 src={category.image}
//                 alt={`${category.name} collection`}
//                 fill
//                 sizes="(max-width: 600px) 82vw, (max-width: 1024px) 42vw, 30vw"
//               />

//               <div className="category-card-overlay" />

//               <div className="category-card-content">
//                 <div className="category-card-bottom">
//                   <h3>{category.name}</h3>

//                   <span className="category-card-arrow" aria-hidden="true">
//                     <HiChevronRight />
//                   </span>
//                 </div>
//               </div>
//             </Link>
//           ))}
//         </div>

//         <div className="categories-footer">
//           <span>DISCOVER YOUR NEXT LOOK</span>
//           <span className="categories-footer-line" />
//           <span>05 COLLECTIONS</span>
//         </div>
//       </div>
//     </section>
//   );
// }

// -----------------------------------Category with Card--------------------------------------

import { LucideShirt } from "lucide-react";
import { LuFlower2, LuGem, LuWind } from "react-icons/lu";
import Link from "next/link";
import { HiChevronRight } from "react-icons/hi";
import { GiTrousers } from "react-icons/gi";

const categories = [
  {
    number: "01",
    name: "Tops",
    description: "Everyday essentials, elevated.",
    value: "Tops",
    symbol: <LucideShirt />,
  },
  {
    number: "02",
    name: "Bottoms",
    description: "Find your perfect fit.",
    value: "Bottoms",
    symbol: <GiTrousers />,
  },
  {
    number: "03",
    name: "Dresses",
    description: "One-piece statements.",
    value: "Dresses",
    symbol: <LuGem />,
  },
  {
    number: "04",
    name: "Outerwear",
    description: "Layers with character.",
    value: "Outerwear",
    symbol: <LuWind />,
  },
  {
    number: "05",
    name: "Ethnic Wear",
    description: "Tradition, reimagined.",
    value: "Ethnic Wear",
    symbol: <LuFlower2 />,
  },
];

export default function FeaturedCategories() {
  return (
    <section className="categories-section">
      <div className="categories-inner">
        <div className="categories-header">
          <div className="categories-heading-content">
            <p className="categories-label">EXPLORE BY STYLE</p>

            <h2>
              Find your next <span>look.</span>
            </h2>
          </div>

          <p className="categories-description">
            Explore thoughtfully selected clothing categories and discover
            pieces that feel like you.
          </p>
        </div>

        <div className="categories-grid">
          {categories.map((category) => (
            <Link
              key={category.value}
              href={`/explore?category=${encodeURIComponent(category.value)}`}
              className="category-card"
              aria-label={`Explore ${category.name}`}
            >
              <span className="category-number">{category.number}</span>

              <div className="category-content">
                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </div>

              <span className="category-symbol" aria-hidden="true">
                {category.symbol}
              </span>

              <span className="category-arrow" aria-hidden="true">
                <HiChevronRight />
              </span>
            </Link>
          ))}
        </div>

        <div className="categories-footer">
          <span>05 CATEGORIES</span>
          <span>MADE TO MATCH YOUR STYLE</span>
        </div>
      </div>
    </section>
  );
}
