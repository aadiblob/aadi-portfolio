import { ModelViewer, type ViewerModel } from "@/components/cad/ModelViewer";
import styles from "./CoffeeMakerSection.module.css";

const drawing = "/docs/MainAssemblyDrawing.pdf";

const models = [
  {
    label: "Full assembly",
    caption: "Master assembly · Three-person team",
    src: "/models/braun/full-assembly.glb",
    // The master assembly faces -X. The reference views use its Y-up coordinates.
    orbitLimits: { azimuth: [-123, -51], polar: [45, 125] },
  },
  { label: "Carafe pot", caption: "Carafe pot · My work", src: "/models/braun/carafe-pot.glb" },
  { label: "Carafe handle", caption: "Carafe handle · My work", src: "/models/braun/carafe-handle.glb" },
  { label: "Carafe lid", caption: "Carafe lid · My work", src: "/models/braun/carafe-lid.glb" },
  { label: "Baseplate", caption: "Baseplate · My work", src: "/models/braun/baseplate.glb" },
  { label: "Outer shell", caption: "Large outer housing shell · My work", src: "/models/braun/outer-shell.glb" },
  { label: "Upper lid", caption: "Upper lid · My work", src: "/models/braun/upper-lid.glb" },
  { label: "Water filter lid", caption: "Upper water filter lid · My work", src: "/models/braun/water-filter-lid.glb" },
] satisfies readonly [ViewerModel, ...ViewerModel[]];

export function CoffeeMakerSection() {
  return (
    <section className={`${styles.section} section-shell`} id="coffee-maker" aria-labelledby="coffee-maker-title">
      <header className={styles.header}>
        <p className="project-label">03 / Mechanical design</p>
        <div className={styles.projectHeading}>
          <div>
            <h2 id="coffee-maker-title">Coffee Maker Reverse Engineering</h2>
            <p className={styles.subtitle}>Parametric CAD Modeling &amp; Assembly Reconstruction.</p>
          </div>
          <p className={styles.date}>December 2026<br />SolidWorks</p>
        </div>
      </header>

      <ModelViewer
        title="Coffee maker CAD viewer"
        models={models}
        autoLoad
        viewDirection={[-1.65, 0.9, 0.95]}
        poster="/images/braun/MainAssembly.webp"
        posterAlt="SolidWorks render of the full Braun coffee maker assembly with the carafe in place and the rear lid raised"
      />

      <div className={styles.details}>
        <section className={styles.overview} aria-labelledby="braun-overview">
          <h3 id="braun-overview">Project overview</h3>
          <p>
            Our three-person team reverse-engineered a Braun coffee maker in SolidWorks for ME 5680 at
            The Ohio State University. We assembled the individual models into a master assembly that
            shows how the carafe, enclosure, and internal components fit together.
          </p>
          <dl className={styles.scope}>
            <div><dt>Part files</dt><dd>19</dd></div>
            <div><dt>Subassemblies</dt><dd>4</dd></div>
            <div><dt>Master assembly</dt><dd>1</dd></div>
          </dl>
        </section>

        <section className={styles.contributions} aria-labelledby="braun-contributions">
          <h3 id="braun-contributions">My contributions</h3>
          <p>I modeled these components for the team assembly.</p>
          <ul>
            <li>Complete carafe subassembly, including the pot, handle, and lid</li>
            <li>Baseplate</li>
            <li>Large outer housing shell</li>
            <li>Both upper lids</li>
          </ul>
        </section>
      </div>

      <section className={styles.documentation} aria-labelledby="braun-documentation">
        <div>
          <h3 id="braun-documentation">Engineering documentation</h3>
          <p>Master assembly drawing · PDF</p>
        </div>
        <div className={styles.documentActions}>
          <a href={drawing} target="_blank" rel="noreferrer">View drawing <span aria-hidden="true">↗</span></a>
          <a href={drawing} download>Download PDF <span aria-hidden="true">↓</span></a>
        </div>
      </section>
    </section>
  );
}
