import { HiOutlineShoppingBag, HiOutlineUser } from "react-icons/hi";
import { PiCoatHanger } from "react-icons/pi";
import { TbScanEye } from "react-icons/tb";

const features = [
  {
    number: "01",
    titleParts: ["Virtual ", "Try-On"],
    description:
      "See how clothing looks on you before making a purchase with our AI-powered virtual try-on experience.",
    tags: ["AI Preview", "Real Fit"],
    icon: <TbScanEye />,
  },
  {
    number: "02",
    titleParts: ["Your Choice of ", "Model"],
    description:
      "Use your own photo or select an AI-generated model to explore different looks and styles.",
    tags: ["Your Photo", "AI Model"],
    icon: <HiOutlineUser />,
  },
  {
    number: "03",
    titleParts: ["Clothing for ", "Every Style"],
    description:
      "Explore tops, bottoms, dresses, outerwear and ethnic wear in one convenient place.",
    tags: ["Western", "Ethnic Wear"],
    icon: <PiCoatHanger />,
  },
  {
    number: "04",
    titleParts: ["Easy ", "Shopping Experience"],
    description:
      "Discover new outfits, explore different colors and find styles that match your taste.",
    tags: ["Color Swatches", "Curated Picks"],
    icon: <HiOutlineShoppingBag />,
  },
];

export default function WhyChooseUs() {
  return (
    <section
      className="why-choose-us-section"
      aria-labelledby="why-choose-us-title"
    >
      <div className="why-choose-us-container">
        <header className="why-choose-us-header">
          <span className="why-choose-us-label">THE DIFFERENCE</span>

          <h2 id="why-choose-us-title">
            Why Choose <span>Us?</span>
          </h2>

          <p>
            Discover a smarter way to explore fashion with AI-powered virtual
            try-on, personalized styling and a seamless shopping experience.
          </p>
        </header>

        <div className="why-choose-us-grid">
          {features.map((feature) => (
            <article className="why-choose-us-card" key={feature.number}>
              <div className="why-choose-us-frame" aria-hidden="true">
                <span className="why-choose-us-corner why-choose-us-corner--tl" />
                <span className="why-choose-us-corner why-choose-us-corner--tr" />
                <span className="why-choose-us-corner why-choose-us-corner--bl" />
                <span className="why-choose-us-corner why-choose-us-corner--br" />
              </div>

              <div className="why-choose-us-card-top">
                <div className="why-choose-us-icon" aria-hidden="true">
                  {feature.icon}
                </div>

                <span className="why-choose-us-number">{feature.number}</span>
              </div>

              <div className="why-choose-us-content">
                <h3>
                  {feature.titleParts[0]}
                  <span>{feature.titleParts[1]}</span>
                </h3>
                <p>{feature.description}</p>
              </div>

              <div className="why-choose-us-tags">
                {feature.tags.map((tag, index) => (
                  <span
                    key={tag}
                    className={`why-choose-us-tag ${
                      index === 1 ? "why-choose-us-tag--accent" : ""
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
