// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LibraryCard from "@/components/LibraryCard";
import type { LibraryGame } from "@/lib/library";

// Swap next/image for a plain <img>, since image optimization only runs inside Next.
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const hades: LibraryGame = {
  id: "abc123",
  rawgId: 274755,
  title: "Hades",
  coverUrl: "https://media.rawg.io/media/games/hades.jpg",
  genres: ["Action", "Indie"],
  status: "Completed",
  rating: 4.5,
  isFavorite: true,
};

describe("LibraryCard", () => {
  it("shows the title, status, and rating", () => {
    render(<LibraryCard game={hades} />);

    expect(screen.getByRole("heading", { name: "Hades" })).toBeInTheDocument();
    expect(screen.getByText("Completed · 4.5★")).toBeInTheDocument();
  });

  it("links to the edit page for that game", () => {
    render(<LibraryCard game={hades} />);

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/dashboard/274755",
    );
  });

  it("leaves out the rating when there isn't one", () => {
    render(
      <LibraryCard game={{ ...hades, status: "Playing", rating: null }} />,
    );

    expect(screen.getByText("Playing")).toBeInTheDocument();
    expect(screen.queryByText(/★/)).not.toBeInTheDocument();
  });

  it("shows a placeholder when there is no cover", () => {
    render(<LibraryCard game={{ ...hades, coverUrl: "" }} />);

    expect(screen.getByText("No cover")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});