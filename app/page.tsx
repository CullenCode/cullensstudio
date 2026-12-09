import Image from "next/image";
import Link from "next/link";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const projects = [
  {
    number: "01",
    name: "Lamb Burger",
    type: "Food · Burger",
    image: {
      src: `${basePath}/lamb-burger.jpg`,
      alt: "A lamb burger served on a plate beside a bouquet of bright flowers",
    },
    art: null,
    mark: null,
    artTitle: null,
  },
  {
    number: "02",
    name: "Fourth of July",
    type: "Food · Cookout",
    image: {
      src: `${basePath}/fourth-of-july.jpg`,
      alt: "A Fourth of July cookout plate with sausages, a cheeseburger and grilled food",
    },
    art: null,
    mark: null,
    artTitle: null,
  },
  {
    number: "03",
    name: "Open Faced BLT",
    type: "Food · Sandwich",
    image: {
      src: `${basePath}/blt.jpg`,
      alt: "A BLT sandwich on a wooden board beside a bouquet of bright flowers",
    },
    art: null,
    mark: null,
    artTitle: null,
  },
];

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Cullen's Studio home">
          CULLEN<span>’</span>S STUDIO
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#work">Work</a>
          <a href="#about">Kitchen</a>
          <Link href="/about-us">About Us</Link>
          <Link href="/plants">Plants</Link>
          <a href={`${basePath}/cullens-extended-history/`}>Extended History</a>
        </nav>
      </header>

      <section className="hero" id="home" aria-labelledby="hero-title">
        <div className="hero-photo">
          <Image
            src={`${basePath}/home-studio.jpg`}
            alt="A home music studio with a keyboard, records, plants, and a sleeping cat"
            fill
            loading="eager"
            sizes="100vw"
          />
        </div>
        <div className="hero-copy">
          <h1 id="hero-title">What’s Cooking, Good Looking?</h1>
          <div className="hero-bottom">
            <a href="#work" className="circle-link" aria-label="Explore selected work">
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </section>

      <section className="work-section" id="work" aria-labelledby="work-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span /> A FEW RECENT FAVORITES</p>
            <h2 id="work-title">Selected Work<span className="accent-dot">.</span></h2>
          </div>
        </div>
        <article className="featured-project" aria-labelledby="featured-project-title">
          <div className="featured-photo">
            <Image
              src={`${basePath}/pizza.jpg`}
              alt="A rectangular pizza cooling on a wire rack"
              fill
              sizes="(max-width: 520px) 86vw, (max-width: 800px) 40vw, 34vw"
            />
          </div>
          <div className="featured-info">
            <p className="eyebrow"><span /> FROM THE KITCHEN</p>
            <h3 id="featured-project-title">Pizza</h3>
            <p className="featured-type">Food · Pizza</p>
          </div>
        </article>
        <div className="project-grid">
          {projects.map((project) => (
            <article className="project" key={project.number}>
              {project.image ? (
                <div className="project-photo">
                  <Image
                    src={project.image.src}
                    alt={project.image.alt}
                    fill
                    sizes="(max-width: 800px) 46vw, 29vw"
                  />
                  <span className="project-number">{project.number}</span>
                </div>
              ) : (
                <div className={`project-art ${project.art}`} aria-hidden="true">
                  <span className="project-number">{project.number}</span>
                  <span className="project-art-mark">{project.mark}</span>
                  <span className="project-art-title">{project.artTitle}</span>
                </div>
              )}
              <div className="project-caption">
                <h3>{project.name}</h3>
                <p>{project.type}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="kitchen-section" id="about" aria-label="Kitchen" />

      <section className="plants-section" id="plants" aria-labelledby="plants-title">
        <div className="plants-photo">
          <Image
            src={`${basePath}/home-studio.jpg`}
            alt="Green plants bringing life to the home studio"
            fill
            sizes="(max-width: 640px) 86vw, 40vw"
          />
        </div>
        <div className="plants-copy">
          <p className="eyebrow"><span /> A LITTLE GREEN</p>
          <h2 id="plants-title">Plants<span className="accent-dot">.</span></h2>
          <p>A little greenery makes the studio feel more like home.</p>
        </div>
      </section>

    </main>
  );
}