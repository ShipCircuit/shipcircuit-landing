import { globeData } from "@/content/globe-data";
import { SCENES } from "@/content/scenes";
import { posterSvg } from "@/globe/poster";

// Written to out/posters/<scene>.svg by the static export.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SCENES.filter((scene) => !scene.flow).map((scene) => ({
    file: `${scene.id}.svg`,
  }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const scene = SCENES.find((s) => `${s.id}.svg` === file);
  if (!scene) return new Response("Not found", { status: 404 });
  return new Response(posterSvg(scene, globeData()), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
