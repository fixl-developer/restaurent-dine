import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Banner = {
  id: string;
  title: string;
  body?: string;
  imageUrl: string;
  ctaLabel: string;
  itemId?: string;
  enabled: boolean;
  startsAt?: string;
  endsAt?: string;
};
type Item = { id: string; name: string };
const field = "w-full rounded-xl border p-3 text-sm bg-white text-gray-900";
export default function AppPromotions() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  async function load() {
    setBusy(true);
    setMessage("");
    try {
      const [content, menu] = await Promise.all([
        api.get<{ appBanners?: Banner[] }>("/landing"),
        api.get<{ categories: { items: Item[] }[] }>("/menu/public"),
      ]);
      setBanners(content.appBanners || []);
      setItems(menu.categories.flatMap((c) => c.items));
      setReady(true);
    } catch {
      setMessage("Could not load promotions. Retry before editing.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function upload(index: number, file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      const body = new FormData();
      body.append("image", file);
      const image = await api.post<{ imageUrl: string }>(
        "/landing/gallery",
        body,
      );
      change(index, { imageUrl: image.imageUrl });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Image upload failed.",
      );
    } finally {
      setBusy(false);
    }
  }
  function change(index: number, patch: Partial<Banner>) {
    setBanners((all) =>
      all.map((b, i) => (i === index ? { ...b, ...patch } : b)),
    );
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await api.patch("/landing", { appBanners: banners });
      setMessage(
        "Promotions saved. Active promotions appear on the guest Home screen.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not save. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Guest app promotions</h2>
        <p className="text-sm text-gray-500">
          Use food photography in a 4:3 composition. Keep the dish near the
          center. Banners advertise offers; discounts are configured in
          Promotions & Loyalty.
        </p>
      </div>
      {message && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">
          {message}
        </p>
      )}
      {!ready && (
        <button type="button" disabled={busy} onClick={load} className={field}>
          Reload
        </button>
      )}
      <fieldset disabled={busy || !ready} className="space-y-5">
        {banners.map((b, index) => (
          <article
            key={b.id}
            className="rounded-2xl bg-white border p-5 grid md:grid-cols-2 gap-5"
          >
            <div className="space-y-3">
              <label className="block text-sm">
                Title
                <input
                  required
                  maxLength={100}
                  className={field}
                  value={b.title}
                  onChange={(e) => change(index, { title: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                Offer description
                <textarea
                  maxLength={240}
                  className={field}
                  value={b.body || ""}
                  onChange={(e) => change(index, { body: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                Upload food image
                <input
                  type="file"
                  accept="image/*"
                  className={field}
                  onChange={(e) => upload(index, e.target.files?.[0])}
                />
              </label>
              <label className="block text-sm">
                Image URL
                <input
                  required
                  type="url"
                  pattern="https://.*"
                  className={field}
                  value={b.imageUrl}
                  onChange={(e) => change(index, { imageUrl: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                Button label
                <input
                  required
                  maxLength={40}
                  className={field}
                  value={b.ctaLabel}
                  onChange={(e) => change(index, { ctaLabel: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                Open dish
                <select
                  className={field}
                  value={b.itemId || ""}
                  onChange={(e) =>
                    change(index, { itemId: e.target.value || undefined })
                  }
                >
                  <option value="">Browse full menu</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </label>
              {(["startsAt", "endsAt"] as const).map((key) => (
                <label key={key} className="block text-sm">
                  {key === "startsAt" ? "Starts at (UTC)" : "Ends at (UTC)"}
                  <input
                    type="datetime-local"
                    className={field}
                    value={b[key]?.slice(0, 16) || ""}
                    onChange={(e) =>
                      change(index, {
                        [key]: e.target.value
                          ? new Date(e.target.value + "Z").toISOString()
                          : undefined,
                      })
                    }
                  />
                </label>
              ))}
              <label className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={b.enabled}
                  onChange={(e) => change(index, { enabled: e.target.checked })}
                />
                Published
              </label>
              <div className="flex gap-4 text-sm">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() =>
                    setBanners((all) => {
                      const next = [...all];
                      [next[index - 1], next[index]] = [
                        next[index],
                        next[index - 1],
                      ];
                      return next;
                    })
                  }
                >
                  Move up
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBanners((all) => all.filter((x) => x.id !== b.id))
                  }
                >
                  Remove banner
                </button>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl bg-[#231b1c] text-[#fff2dc] self-start">
              <div className="aspect-[4/3] bg-[#45312b]">
                {b.imageUrl && (
                  <img
                    src={b.imageUrl}
                    alt={b.title}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
              <div className="p-5 space-y-3">
                <h3 className="text-2xl font-serif">
                  {b.title || "Your headline"}
                </h3>
                <p className="text-sm">{b.body}</p>
                <span className="inline-block rounded-full bg-[#ffad78] text-[#342017] px-5 py-3">
                  {b.ctaLabel}
                </span>
              </div>
            </div>
          </article>
        ))}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={banners.length >= 8}
            className="border rounded-xl px-5 py-3"
            onClick={() =>
              setBanners((all) => [
                ...all,
                {
                  id: crypto.randomUUID(),
                  title: "",
                  imageUrl: "",
                  ctaLabel: "Explore the menu",
                  enabled: false,
                },
              ])
            }
          >
            Add banner
          </button>
          <button
            className="bg-gray-900 text-white rounded-xl px-5 py-3"
            type="submit"
          >
            Save promotions
          </button>
        </div>
      </fieldset>
    </form>
  );
}
