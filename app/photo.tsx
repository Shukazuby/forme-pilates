import Image, { getImageProps } from "next/image";

export function Photo({ asset, alt, sizes = "(max-width: 760px) 100vw, 55vw" }: {
  asset: string;
  alt: string;
  sizes?: string;
}) {
  return <Image src={`/forme/${asset}.webp`} alt={alt} fill sizes={sizes} />;
}

export function HeroPhoto() {
  const shared = {
    alt: "A Nigerian woman in espresso activewear stretching on a timber reformer in a sunlit studio",
    sizes: "100vw",
    loading: "eager" as const,
    fetchPriority: "high" as const,
  };
  const { props: { srcSet: mobile } } = getImageProps({
    ...shared, src: "/forme/hero-mobile.webp", width: 640, height: 941,
  });
  const { props: desktop } = getImageProps({
    ...shared, src: "/forme/hero.webp", width: 1672, height: 941,
  });
  return <picture>
    <source media="(max-width: 760px)" srcSet={mobile} sizes={shared.sizes} />
    <img {...desktop} alt={shared.alt} />
  </picture>;
}
