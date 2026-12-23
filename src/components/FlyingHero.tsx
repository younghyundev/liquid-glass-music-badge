import { SHOWCASE_TRACKS, buildPlayerSvgUrl } from "../showcase-tracks";
import styles from "./FlyingHero.module.css";
import FlyingIconStage from "./FlyingIconStage";
import GlassButton from "./GlassButton";

const track = SHOWCASE_TRACKS[0];

export default function FlyingHero() {
  return (
    <FlyingIconStage>
      <section className={styles.hero} aria-labelledby="lp-hero-title">
        <h1 id="lp-hero-title" className={styles.title}>
          Your README, now playing.
        </h1>
        <p className={styles.lede}>Paste a YouTube link and get an animated glass music card for your GitHub profile.</p>
        <div className={styles.actions}>
          <GlassButton href="/try" variant="primary" width={220} height={56}>
            Generate yours
          </GlassButton>
          <GlassButton href="#showcase" variant="ghost" width={190} height={56}>
            See examples
          </GlassButton>
        </div>
        <div className={styles.cardScene}>
          <img
            className={styles.card}
            src={buildPlayerSvgUrl(track)}
            alt={`Music badge for ${track.title} by ${track.artist}`}
            width={920}
            height={424}
          />
        </div>
      </section>
    </FlyingIconStage>
  );
}
