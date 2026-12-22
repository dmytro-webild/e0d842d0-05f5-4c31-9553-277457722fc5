import HeroTwinCarStage from "@/components/sections/hero/HeroTwinCarStage";
import AboutTwinCarIntro from "@/components/sections/about/AboutTwinCarIntro";
import MetricsTwinCarFigures from "@/components/sections/metrics/MetricsTwinCarFigures";
import ProcessAeroPressure from "@/components/sections/features/ProcessAeroPressure";
import FeaturesCarAnatomy from "@/components/sections/features/FeaturesCarAnatomy";
import ProductPaintTurntable from "@/components/sections/product/ProductPaintTurntable";
import FeaturesTwinCompare from "@/components/sections/features/FeaturesTwinCompare";
import CtaTwinCarSwap from "@/components/sections/statement/CtaTwinCarSwap";
import CarDuoStage from "@/components/kit/CarDuoStage";
import LoaderStudioWarmup from "@/components/loaders/LoaderStudioWarmup";

export default function HomePage() {
  return (
    <>
      <CarDuoStage
        label="Choose film finish"
        switchAfterIntro
        cars={[
          {
            name: "Gloss",
            code: "XO",
            src: "https://img.b2bpic.net/free-photo/auto-service-salon-doign-car-wrapping_23-2149593822.jpg",
            length: 4.535,
            paintMaterial: "body_main",
            wheels: "wheel_rim|tire_main|discs_Discs",
            tail: "^red_light_main$",
            paint: {
              color: "rgb(200, 205, 210)",
              metalness: 0.85,
              roughness: 0.12
            },
            topSpeed: 330,
            downforce: 170,
            engine: [
              -1.7,
              0.8,
              0
            ],
            cockpit: [
              0.1,
              1,
              0.2
            ]
          },
          {
            name: "Matte",
            code: "XO",
            src: "https://img.b2bpic.net/free-photo/auto-service-salon-doign-car-wrapping_23-2149593822.jpg",
            length: 4.535,
            paintMaterial: "body_main",
            wheels: "wheel_rim|tire_main|discs_Discs",
            tail: "^red_light_main$",
            paint: {
              color: "rgb(200, 205, 210)",
              metalness: 0.15,
              roughness: 0.85
            },
            accent: "rgb(225, 29, 42)",
            topSpeed: 330,
            downforce: 170,
            engine: [
              -1.7,
              0.8,
              0
            ],
            cockpit: [
              0.1,
              1,
              0.2
            ]
          }
        ]}
      />

      <LoaderStudioWarmup
        label="Loading XO PPF Experience"
        errorLabel="Could not load the vehicle"
      />

      <div id="hero" data-webild-section="HeroTwinCarStage" data-webild-section-id="HeroTwinCarStage-1" data-section="hero" className="relative z-[1]" data-scene>
        <HeroTwinCarStage
          cars={[
            {
              title: "INVISIBLE ARMOR",
              titleMuted: "UP TO 15 YEARS",
              description: "Multi-layer TPU paint protection film, made in XO factories with premium raw materials and a warranty of up to 15 years."
            },
            {
              title: "INVISIBLE ARMOR",
              titleMuted: "UP TO 15 YEARS",
              description: "Multi-layer TPU paint protection film, made in XO factories with premium raw materials and a warranty of up to 15 years."
            }
          ]}
          primaryButton={{
            text: "Find a dealer",
            href: "/network"
          }}
          secondaryButton={{
            text: "Explore the film",
            href: "#process"
          }}
          scrollLabel="Scroll"
        />
      </div>

      <div id="about" data-webild-section="AboutTwinCarIntro" data-webild-section-id="AboutTwinCarIntro-1" data-section="about" className="relative z-[1]">
        <AboutTwinCarIntro
          label="Manufacturing & Quality"
          cars={[
            {
              title: "Quality starts",
              titleEnd: "at the factory.",
              description: "Every batch goes through practical tests, lab checks and quality control of raw materials, layers, flexibility and weather resistance. Manufacturing and inspection follow ISO 9001:2015 quality management principles."
            },
            {
              title: "Quality starts",
              titleEnd: "at the factory.",
              description: "Every batch goes through practical tests, lab checks and quality control of raw materials, layers, flexibility and weather resistance. Manufacturing and inspection follow ISO 9001:2015 quality management principles."
            }
          ]}
        />
      </div>

      <div id="metrics" data-webild-section="MetricsTwinCarFigures" data-webild-section-id="MetricsTwinCarFigures-1" data-section="metrics" className="relative z-[1]" data-scene>
        <MetricsTwinCarFigures
          label="By the numbers"
          items={[
            {
              label: "Warranty",
              suffix: "yrs warranty",
              values: [15, 15]
            },
            {
              label: "Protection Stack",
              suffix: "layers",
              values: [7, 7]
            },
            {
              label: "Material Grade",
              suffix: "% TPU",
              values: [100, 100]
            },
            {
              label: "Thickness Options",
              suffix: "MIL",
              values: [7.5, 10],
              decimals: 1
            },
            {
              label: "Quality Standard",
              suffix: "ISO 9001",
              values: [2015, 2015]
            }
          ]}
        />
      </div>

      <div id="process" data-webild-section="ProcessAeroPressure" data-webild-section-id="ProcessAeroPressure-1" data-section="process" className="relative z-[1]" data-scene>
        <ProcessAeroPressure
          label="Technology"
          title="7 layers."
          titleEnd="One invisible"
          titleMuted="shield."
          cars={[
            {
              items: [
                { title: "1. Nano Ceramic Top Coat", description: "High gloss, repels water and dirt." },
                { title: "2. Self-Healing Coating", description: "Fine scratches disappear with heat and sun." },
                { title: "3. Clear Protective Top Coat", description: "Extra scratch resistance and clarity." },
                { title: "4. TPU Base Layer", description: "Flexible, strong, absorbs surface impacts." },
                { title: "5. PCDL Base Layer", description: "Reinforces the film's structure." },
                { title: "6. German Adhesive", description: "Even, stable adhesion." },
                { title: "7. Release Film", description: "Protects the adhesive, removed at install." }
              ]
            },
            {
              items: [
                { title: "1. Nano Ceramic Top Coat", description: "High gloss, repels water and dirt." },
                { title: "2. Self-Healing Coating", description: "Fine scratches disappear with heat and sun." },
                { title: "3. Clear Protective Top Coat", description: "Extra scratch resistance and clarity." },
                { title: "4. TPU Base Layer", description: "Flexible, strong, absorbs surface impacts." },
                { title: "5. PCDL Base Layer", description: "Reinforces the film's structure." },
                { title: "6. German Adhesive", description: "Even, stable adhesion." },
                { title: "7. Release Film", description: "Protects the adhesive, removed at install." }
              ]
            }
          ]}
          legendLabel="Layer Stack Specs"
          lowLabel="Base Release"
          highLabel="Top Ceramic"
          speedLabel="Layers"
          forceLabel="Years Warranty"
        />
      </div>

      <div id="services" data-webild-section="FeaturesCarAnatomy" data-webild-section-id="FeaturesCarAnatomy-1" data-section="services" className="relative z-[1]" data-scene>
        <FeaturesCarAnatomy
          cars={[
            {
              items: [
                {
                  title: "Nano Ceramic &",
                  titleEnd: "Self-Healing Top Coat",
                  label: "Layers 01–03",
                  description: "1. Nano Ceramic Top Coat: high gloss, repels water and dirt. 2. Self-Healing Coating: fine scratches disappear with heat and sun. 3. Clear Protective Top Coat: extra scratch resistance and clarity."
                },
                {
                  title: "TPU & PCDL",
                  titleEnd: "Core Base Layers",
                  label: "Layers 04–05",
                  description: "4. TPU Base Layer: flexible, strong, absorbs surface impacts. 5. PCDL Base Layer: reinforces the film's structure for maximum durability."
                },
                {
                  title: "German Adhesive &",
                  titleEnd: "Release Film",
                  label: "Layers 06–07",
                  description: "6. German Adhesive: even, stable adhesion without damaging factory paint. 7. Release Film: protects the adhesive, removed cleanly at installation."
                }
              ]
            },
            {
              items: [
                {
                  title: "Nano Ceramic &",
                  titleEnd: "Self-Healing Top Coat",
                  label: "Layers 01–03",
                  description: "1. Nano Ceramic Top Coat: high gloss, repels water and dirt. 2. Self-Healing Coating: fine scratches disappear with heat and sun. 3. Clear Protective Top Coat: extra scratch resistance and clarity."
                },
                {
                  title: "TPU & PCDL",
                  titleEnd: "Core Base Layers",
                  label: "Layers 04–05",
                  description: "4. TPU Base Layer: flexible, strong, absorbs surface impacts. 5. PCDL Base Layer: reinforces the film's structure for maximum durability."
                },
                {
                  title: "German Adhesive &",
                  titleEnd: "Release Film",
                  label: "Layers 06–07",
                  description: "6. German Adhesive: even, stable adhesion without damaging factory paint. 7. Release Film: protects the adhesive, removed cleanly at installation."
                }
              ]
            }
          ]}
        />
      </div>

      <div id="product" data-webild-section="ProductPaintTurntable" data-webild-section-id="ProductPaintTurntable-1" data-section="product" className="relative z-[1]" data-scene>
        <ProductPaintTurntable
          label="Finishes"
          title="Three finishes."
          titleMuted="One quality."
          cars={[
            {
              items: [
                { name: "Gloss PPF — High clarity & shine", color: "rgb(200, 205, 210)", metalness: 0.9, roughness: 0.08 },
                { name: "Satin Matte PPF — Silky touch finish", color: "rgb(180, 185, 190)", metalness: 0.3, roughness: 0.55 },
                { name: "Matte PPF — Up to 90% matte protection", color: "rgb(160, 165, 170)", metalness: 0.1, roughness: 0.88 }
              ]
            },
            {
              items: [
                { name: "Gloss PPF — High clarity & shine", color: "rgb(200, 205, 210)", metalness: 0.9, roughness: 0.08 },
                { name: "Satin Matte PPF — Silky touch finish", color: "rgb(180, 185, 190)", metalness: 0.3, roughness: 0.55 },
                { name: "Matte PPF — Up to 90% matte protection", color: "rgb(160, 165, 170)", metalness: 0.1, roughness: 0.88 }
              ]
            }
          ]}
        />
      </div>

      <div id="features" data-webild-section="FeaturesTwinCompare" data-webild-section-id="FeaturesTwinCompare-1" data-section="features" className="relative z-[1]">
        <FeaturesTwinCompare
          label="Specifications"
          title="Three finishes."
          titleEnd="One"
          titleMuted="quality."
          description="Same raw materials, technology and core structure in every XO film. Only finish and thickness change."
          columns={[
            "7.5 MIL Film",
            "10 MIL Film"
          ]}
          rows={[
            {
              label: "Protection Level",
              values: [
                "Advanced protection, high flexibility",
                "Thicker, higher impact protection"
              ]
            },
            {
              label: "Thickness Spec",
              values: [
                "7.5 MIL (190 microns)",
                "10 MIL (254 microns)"
              ]
            },
            {
              label: "Core Structure",
              values: [
                "7-Layer TPU Stack",
                "7-Layer TPU Stack"
              ]
            },
            {
              label: "Top Coat",
              values: [
                "Nano Ceramic Self-Healing",
                "Nano Ceramic Self-Healing"
              ]
            },
            {
              label: "Finishes Available",
              values: [
                "Gloss / Satin Matte / Matte",
                "Gloss / Satin Matte / Matte"
              ]
            },
            {
              label: "Adhesive",
              values: [
                "German Ultra-Clear",
                "German Ultra-Clear"
              ]
            },
            {
              label: "Warranty",
              values: [
                "Up to 15 Years",
                "Up to 15 Years"
              ]
            }
          ]}
          buttonText="Find a dealer"
        />
      </div>

      <div id="cta" data-webild-section="CtaTwinCarSwap" data-webild-section-id="CtaTwinCarSwap-1" data-section="cta" className="relative z-[1]" data-scene>
        <CtaTwinCarSwap
          hold={false}
          secondaryButton={{ text: "Find a dealer", href: "/network" }}
          cars={[
            {
              label: "XO Paint Protection Film",
              title: "Protect your",
              titleMuted: "vehicle.",
              buttonText: "Switch finish"
            },
            {
              label: "Up to 15-Year Warranty",
              title: "Invisible armor",
              titleMuted: "by XO.",
              buttonText: "Switch finish"
            }
          ]}
        />
      </div>
    </>
  );
}