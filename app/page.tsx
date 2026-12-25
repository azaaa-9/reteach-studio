"use client";
import { Fragment, useEffect, useState, useRef } from "react";
import {
  MAX_FILE_BYTES,
  MAX_ATTACHMENTS,
  MAX_PERSON_NAME,
  type Person,
} from "../lib/types";
import FilePreview, { fileIcon } from "./file-preview";
import { sendFile, readJson } from "../lib/client-upload";
import {
  Leaf,
  Plus,
  Search,
  LayoutGrid,
  Monitor,
  GraduationCap,
  Presentation,
  BookOpen,
  Images,
  ChartNoAxesCombined,
  FileText,
  Link2,
  Download,
  X,
  Edit3,
  Trash2,
  FolderOpen,
  Eye,
  ImagePlus,
  Upload,
  Menu,
  Check,
  ChevronDown,
  ExternalLink,
  Users,
} from "lucide-react";
type Attachment = { key: string; name: string; type: string; size: number };
type Card = {
  id: string;
  title: string;
  category: string;
  description: string;
  url: string;
  files: Attachment[];
  created: number;
  personId?: string;
};
const cats = [
  {
    name: "Миний бүтээл",
    icon: Monitor,
    color: "#dcebdc",
    ink: "#30613f",
    desc: "Өөрийн вебсайт, цахим хэрэглэгдэхүүн",
  },
  {
    name: "Сурагчдын бүтээл",
    icon: GraduationCap,
    color: "#e7e9f8",
    ink: "#4f568c",
    desc: "Вебсайт, төсөл, бие даалт",
  },
  {
    name: "PPT",
    icon: Presentation,
    color: "#f5e5d0",
    ink: "#996132",
    desc: "Илтгэл, танилцуулга, хичээлийн слайд",
  },
  {
    name: "Ном, материал",
    icon: BookOpen,
    color: "#e9e5d7",
    ink: "#78643c",
    desc: "Уншсан ном, судалгаа, тэмдэглэл",
  },
  {
    name: "Фото, видео",
    icon: Images,
    color: "#e0eee7",
    ink: "#3e795e",
    desc: "Хичээлийн үйл явц, дурсамж",
  },
  {
    name: "Үр дүн",
    icon: ChartNoAxesCombined,
    color: "#e2efce",
    ink: "#527535",
    desc: "Ахиц, үнэлгээ, судалгааны үр дүн",
  },
  {
    name: "Төлөвлөгөө",
    icon: FileText,
    color: "#e5e9ed",
    ink: "#4f6577",
    desc: "Хичээлийн төлөвлөгөө, арга зүй",
  },
];
const catInfo = (n: string) => cats.find((c) => c.name === n) || cats[0];
const fileUrl = (f: Attachment, cardId: string, download = false) =>
  "/api/files?key=" +
  encodeURIComponent(f.key) +
  "&card=" +
  encodeURIComponent(cardId) +
  (download ? "&download=1" : "");
const isImage = (f: Attachment) =>
  /^image\/(jpeg|png|gif|webp|avif)$/.test(f.type);
const size = (n: number) =>
  n < 1048576
    ? Math.max(1, Math.round(n / 1024)) + " KB"
    : (n / 1048576).toFixed(1) + " MB";
const demo: Card = {
  id: "",
  title: "EcoSort — Ногоон ирээдүй",
  category: "Миний бүтээл",
  description:
    "Web Development, математик, ногоон орчныг хослуулсан интерактив хог ангилах вебсайт.",
  url: "https://ecosort-reteach-27z08.docilemonkey32.chatgpt.site",
  files: [],
  created: Date.now(),
};
export default function Home() {
  const [cards, setCards] = useState<Card[]>([]),
    [canEdit, setCanEdit] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("Бүгд"),
    [sort, setSort] = useState("new"),
    [viewMode, setViewMode] = useState(false),
    [mobile, setMobile] = useState(false);
  const [selected, setSelected] = useState<Card | null>(null),
    [editor, setEditor] = useState(false),
    [editing, setEditing] = useState<Card | null>(null),
    [title, setTitle] = useState(""),
    [cat, setCat] = useState(cats[0].name),
    [description, setDescription] = useState(""),
    [url, setUrl] = useState(""),
    [files, setFiles] = useState<File[]>([]),
    [removed, setRemoved] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [formError, setFormError] = useState(""),
    [preview, setPreview] = useState<Attachment | null>(null),
    [confirm, setConfirm] = useState(false),
    [toast, setToast] = useState("");
  const [people, setPeople] = useState<Person[]>([]),
    [personId, setPersonId] = useState(""),
    [cardPerson, setCardPerson] = useState(""),
    [personForm, setPersonForm] = useState(false),
    [editingPerson, setEditingPerson] = useState<Person | null>(null),
    [personName, setPersonName] = useState(""),
    [personError, setPersonError] = useState(""),
    [confirmPerson, setConfirmPerson] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"local" | "blob">("local"),
    [loginOpen, setLoginOpen] = useState(false),
    [password, setPassword] = useState(""),
    [loginError, setLoginError] = useState(""),
    [locked, setLocked] = useState(false),
    [uploadStatus, setUploadStatus] = useState(""),
    [uploadPercent, setUploadPercent] = useState(0);
  const uploaded = useRef(new Map<File, Attachment>());
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    try {
      await readJson(
        await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        })
      );
      setPassword("");
      setLoginOpen(false);
      setViewMode(false);
      await load();
    } catch (e) {
      setLoginError(e instanceof Error ? e.message : "Нэвтрэх алдаа.");
    }
  }
  async function logout() {
    await fetch("/api/auth", { method: "DELETE" });
    setViewMode(false);
    await load();
  }

  async function load() {
    try {
      const r = await fetch("/api/cards", { cache: "no-store" });
      const data = await readJson<{
        cards: Card[];
        people: Person[];
        canEdit: boolean;
        mode: "local" | "blob";
      }>(r);
      setCards(data.cards);
      setPeople(
        data.people.sort((a, b) => a.name.localeCompare(b.name, "mn"))
      );
      setCanEdit(data.canEdit);
      setMode(data.mode);
      setLocked(false);
      setError("");
    } catch (e) {
      setCards([]);
      setPeople([]);
      setCanEdit(false);
      const msg = e instanceof Error ? e.message : "Материал ачаалж чадсангүй.";
      setLocked(msg.includes("нууц үгээ"));
      setError(msg);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 3200);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        if (preview) setPreview(null);
        else if (editor) setEditor(false);
        else if (personForm) setPersonForm(false);
        else setSelected(null);
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [editor, preview, busy, personForm]);
  const editEnabled = canEdit && !viewMode;
  const active = people.find((p) => p.id === personId);
  const personOf = (c: Card) => people.find((p) => p.id === c.personId);
  // Everything on the page (menu counts, hero, gallery) follows the chosen person.
  const scoped = active ? cards.filter((c) => c.personId === active.id) : cards;
  function choosePerson(id: string) {
    setPersonId(id);
    setCategory("Бүгд");
    setQuery("");
    setMobile(false);
  }
  function openPersonForm(person?: Person) {
    setEditingPerson(person || null);
    setPersonName(person?.name || "");
    setPersonError("");
    setConfirmPerson(false);
    setPersonForm(true);
    setMobile(false);
  }
  async function savePerson(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setPersonError("");
    try {
      const { person } = await readJson<{ person: Person }>(
        await fetch("/api/people", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingPerson?.id, name: personName }),
        })
      );
      await load();
      choosePerson(person.id);
      setPersonForm(false);
      setToast(editingPerson ? "Нэр шинэчлэгдлээ." : "Хүн нэмэгдлээ.");
    } catch (e) {
      setPersonError(e instanceof Error ? e.message : "Хадгалж чадсангүй.");
    } finally {
      setBusy(false);
    }
  }
  async function deletePerson() {
    if (!editingPerson) return;
    setBusy(true);
    setPersonError("");
    try {
      await readJson(
        await fetch("/api/people", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingPerson.id }),
        })
      );
      await load();
      choosePerson("");
      setPersonForm(false);
      setToast("Хүн устгагдлаа.");
    } catch (e) {
      setPersonError(e instanceof Error ? e.message : "Устгаж чадсангүй.");
    } finally {
      setBusy(false);
    }
  }
  function openEditor(card?: Card, category?: string) {
    setEditing(card?.id ? card : null);
    setTitle(card?.title || "");
    setCat(card?.category || category || cats[0].name);
    setCardPerson((card?.id ? personOf(card) : active)?.id || "");
    setDescription(card?.description || "");
    setUrl(card?.url || "");
    setFiles([]);
    uploaded.current.clear();
    setUploadStatus("");
    setUploadPercent(0);
    setRemoved([]);
    setFormError("");
    setEditor(true);
    setSelected(null);
  }
  function addFiles(list: FileList | File[]) {
    const next = [...files, ...Array.from(list)];
    const kept = (editing?.files || []).filter((f) => !removed.includes(f.key));
    if (
      next.length + kept.length > MAX_ATTACHMENTS ||
      next.some((f) => f.size > MAX_FILE_BYTES || f.size === 0)
    ) {
      setFormError(
        "1000 хүртэл файл, нэг файл 5 GB хүртэл. Хоосон файл оруулахгүй."
      );
      return;
    }
    setFormError("");
    setFiles(next);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    setUploadPercent(0);
    try {
      const all: Attachment[] = [];
      const total = files.reduce((n, f) => n + f.size, 0);
      let sent = 0;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setUploadStatus(`${i + 1}/${files.length} · ${f.name}`);
        let attachment = uploaded.current.get(f);
        if (!attachment) {
          attachment = await sendFile(f, mode, (p) =>
            setUploadPercent(
              total
                ? Math.round(((sent + (f.size * p) / 100) / total) * 100)
                : 0
            )
          );
          uploaded.current.set(f, attachment);
        }
        all.push(attachment);
        sent += f.size;
        setUploadPercent(total ? Math.round((sent / total) * 100) : 100);
      }
      setUploadStatus("Материалын мэдээллийг хадгалж байна…");
      await readJson(
        await fetch("/api/cards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editing?.id,
            title,
            category: cat,
            personId: cardPerson,
            description,
            url,
            files: all,
            remove: removed,
          }),
        })
      );
      setEditor(false);
      uploaded.current.clear();
      await load();
      if (active) setPersonId(cardPerson);
      setCategory("Бүгд");
      setQuery("");
      setToast("Материал амжилттай хадгалагдлаа.");
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Хадгалж чадсангүй.");
    } finally {
      setBusy(false);
      setUploadStatus("");
    }
  }
  async function deleteCard() {
    if (!selected) return;
    setBusy(true);
    setFormError("");
    try {
      const r = await fetch("/api/cards", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id }),
      });
      await readJson(r);
      setSelected(null);
      setConfirm(false);
      await load();
      setToast("Материал устгагдлаа.");
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Устгаж чадсангүй.");
    } finally {
      setBusy(false);
    }
  }
  const filtered = scoped
    .filter(
      (c) =>
        (category === "Бүгд" || c.category === category) &&
        [
          c.title,
          c.description,
          c.category,
          personOf(c)?.name || "",
          ...c.files.map((f) => f.name),
        ]
          .join(" ")
          .toLocaleLowerCase()
          .includes(query.toLocaleLowerCase().trim())
    )
    .sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title, "mn")
        : sort === "old"
        ? a.created - b.created
        : b.created - a.created
    );
  const categoryMenu = (
    <div className="side-menu">
      <button
        className={"side-btn " + (category === "Бүгд" ? "active" : "")}
        onClick={() => {
          setCategory("Бүгд");
          setMobile(false);
        }}
      >
        <LayoutGrid size={19} />
        <span>Бүх материал</span>
        <small>{scoped.length}</small>
      </button>
      {cats.map((c) => (
        <button
          key={c.name}
          className={"side-btn " + (category === c.name ? "active" : "")}
          onClick={() => {
            setCategory(c.name);
            setMobile(false);
          }}
        >
          <c.icon size={19} />
          <span>{c.name}</span>
          <small>{scoped.filter((a) => a.category === c.name).length}</small>
        </button>
      ))}
    </div>
  );
  return (
    <div className="shell">
      <aside className={mobile ? "sidebar mobile-open" : "sidebar"}>
        <a href="#" className="logo">
          <span className="logo-mark">
            <Leaf size={24} />
          </span>
          <div>
            re:teach<span>studio.</span>
          </div>
        </a>
        <div className="side-label side-people">
          ХҮМҮҮС
          {editEnabled && (
            <button
              className="icon-btn"
              aria-label="Хүн нэмэх"
              title="Хүн нэмэх"
              onClick={() => openPersonForm()}
            >
              <Plus size={18} />
            </button>
          )}
        </div>
        <button
          className={"side-btn " + (active ? "" : "open")}
          aria-expanded={!active}
          onClick={() => choosePerson("")}
        >
          <Users size={19} />
          <span>Бүх хүн</span>
          <small>{cards.length}</small>
        </button>
        {!active && categoryMenu}
        {people.map((p) => (
          <Fragment key={p.id}>
            <div className="person-row">
              <button
                className={"side-btn " + (active?.id === p.id ? "open" : "")}
                aria-expanded={active?.id === p.id}
                title={p.name}
                onClick={() => choosePerson(p.id)}
              >
                <i className="avatar" aria-hidden="true">
                  {Array.from(p.name)[0].toLocaleUpperCase()}
                </i>
                <span>{p.name}</span>
                <small>{cards.filter((c) => c.personId === p.id).length}</small>
              </button>
              {editEnabled && active?.id === p.id && (
                <button
                  className="icon-btn"
                  aria-label={p.name + " засах"}
                  onClick={() => openPersonForm(p)}
                >
                  <Edit3 size={16} />
                </button>
              )}
            </div>
            {active?.id === p.id && categoryMenu}
          </Fragment>
        ))}
        <div className="side-foot">
          <div className="mini-plant">
            <Leaf size={29} />
          </div>
          <strong>Ногоон хөгжил</strong>
          <p>Суралцах, бүтээх</p>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Цэс"
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </button>
          <div className="crumb">
            <LayoutGrid size={17} /> Gallery <span>/</span>{" "}
            {active && (
              <>
                {active.name} <span>/</span>{" "}
              </>
            )}
            {category}
          </div>
          <div className="header-actions">
            {!canEdit && !loading && (
              <button
                className="quiet"
                onClick={() => {
                  setLoginOpen(true);
                  setLoginError("");
                }}
              >
                Нэвтрэх
              </button>
            )}
            {canEdit && mode === "blob" && (
              <button className="quiet" onClick={logout}>
                Гарах
              </button>
            )}
            {canEdit && (
              <button
                className={"quiet " + (viewMode ? "viewing" : "")}
                onClick={() => setViewMode(!viewMode)}
              >
                <Eye size={18} />
                <span>{viewMode ? "Засварлах горим" : "Үзэгчийн горим"}</span>
              </button>
            )}
            {editEnabled && (
              <button className="primary" onClick={() => openEditor()}>
                <Plus size={19} /> Материал нэмэх
              </button>
            )}
          </div>
        </header>
        <section className="hero">
          <div className="hero-img" />
          <div className="hero-body">
            <div className="hero-kicker">
              <Leaf size={17} /> ReTeach · Ногоон хөгжил
            </div>
            <h1>
              Хамтдаа суралцаж,
              <br />
              хамтдаа <em>бүтээе.</em>
            </h1>
            <p>Багшийн хөгжлийн цахим портфолио</p>
            <div className="hero-tags">
              <span>Web Development</span>
              <span>Mathematics</span>
              <span>Green Environment</span>
            </div>
          </div>
          <div className="hero-bottom">
            <div>
              <b>{scoped.length}</b> материал
            </div>
            <div>
              <b>{scoped.reduce((n, c) => n + c.files.length, 0)}</b> файл
            </div>
          </div>
        </section>
        <section className="gallery-section">
          <div className="gallery-heading">
            <div>
              <h2>
                {active && active.name + " · "}
                {category === "Бүгд" ? "Бүтээлийн үзэсгэлэн" : category}
              </h2>
              <p>
                {category === "Бүгд"
                  ? "Сургалт, бүтээл, зураг, мэдлэгийг нэг дор."
                  : catInfo(category).desc}
              </p>
            </div>
            <div className="tools">
              <div className="search">
                <Search size={18} />
                <input
                  aria-label="Материал хайх"
                  placeholder="Материал хайх..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    className="clear"
                    aria-label="Хайлтыг цэвэрлэх"
                    onClick={() => setQuery("")}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <select
                aria-label="Эрэмбэлэх"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="new">Шинэ эхэнд</option>
                <option value="old">Хуучин эхэнд</option>
                <option value="name">Нэрээр</option>
              </select>
            </div>
          </div>
          <div className="tabs">
            {["Бүгд", ...cats.map((c) => c.name)].map((c) => (
              <button
                key={c}
                className={c === category ? "active" : ""}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="empty">
              <p>Материал ачаалж байна...</p>
            </div>
          ) : error ? (
            <div className="empty">
              <p>{error}</p>
              <button
                className="quiet"
                onClick={locked ? () => setLoginOpen(true) : load}
              >
                {locked ? "Нэвтрэх" : "Дахин оролдох"}
              </button>
            </div>
          ) : filtered.length ? (
            <div className="masonry">
              {filtered.map((c) => {
                const info = catInfo(c.category);
                const cover = c.files.find(isImage);
                return (
                  <article
                    key={c.id}
                    className="card"
                    onClick={() => {
                      setSelected(c);
                      setConfirm(false);
                    }}
                  >
                    <button
                      className="card-open"
                      aria-label={c.title + " нээх"}
                      onClick={() => {
                        setSelected(c);
                        setConfirm(false);
                      }}
                    >
                      {cover ? (
                        <img
                          className="cover"
                          src={fileUrl(cover, c.id)}
                          alt={c.title}
                        />
                      ) : (
                        <div
                          className="file-cover"
                          style={{ background: info.color, color: info.ink }}
                        >
                          <info.icon size={48} strokeWidth={1.5} />
                          <span>
                            {c.files.length
                              ? c.files[0].name.split(".").pop()?.toUpperCase()
                              : c.url
                              ? "WEBSITE"
                              : info.name}
                          </span>
                        </div>
                      )}
                      <div className="card-body">
                        <div className="card-meta" style={{ color: info.ink }}>
                          {info.name}
                          {!active && personOf(c) && " · " + personOf(c)?.name}
                        </div>
                        <h3>{c.title}</h3>
                        {c.description && <p>{c.description}</p>}
                        <div className="card-bottom">
                          <span>
                            {c.files.length
                              ? c.files.length + " файл"
                              : c.url
                              ? "Веб холбоос"
                              : "Тэмдэглэл"}
                          </span>
                          {c.url && <Link2 size={17} />}
                        </div>
                      </div>
                    </button>
                    {editEnabled && (
                      <button
                        className="edit-card"
                        aria-label={c.title + " засах"}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditor(c);
                        }}
                      >
                        <Edit3 size={17} />
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty">
              <div className="empty-icon">
                <FolderOpen size={34} />
              </div>
              <h3>
                {query
                  ? "Хайлтаар материал олдсонгүй"
                  : "Энд таны бүтээлүүд байрлана"}
              </h3>
              <p>
                {query
                  ? "Өөр үгээр хайгаад үзээрэй."
                  : editEnabled
                  ? "Зураг, PPT, ном, файл эсвэл вебсайтын холбоосоо нэмээрэй."
                  : "Одоогоор нийтэлсэн материал байхгүй."}
              </p>
              {editEnabled && !query && (
                <button
                  className="primary"
                  onClick={() =>
                    openEditor(
                      undefined,
                      category === "Бүгд" ? undefined : category
                    )
                  }
                >
                  <Plus size={18} /> Материал нэмэх
                </button>
              )}
            </div>
          )}
          {editEnabled && category === "Бүгд" && !query && !loading && (
            <div className="quick">
              <div className="quick-head">
                <h3>Ангиллаар нэмэх</h3>
                <span>Материалын төрлөө сонгоно уу</span>
              </div>
              <div className="quick-grid">
                {cats.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => openEditor(undefined, c.name)}
                  >
                    <div style={{ background: c.color, color: c.ink }}>
                      <c.icon size={23} />
                    </div>
                    <b>{c.name}</b>
                    <Plus size={16} />
                  </button>
                ))}
              </div>
              {!cards.length && (
                <button className="eco-sample" onClick={() => openEditor(demo)}>
                  <Leaf size={20} />
                  <span>
                    <b>EcoSort вебсайтаа нэмэх</b>
                    <small>
                      Өмнө хийсэн бүтээлийн мэдээллийг бэлнээр оруулах
                    </small>
                  </span>
                  <Plus size={18} />
                </button>
              )}
            </div>
          )}
        </section>
        <footer>
          ReTeach Studio{" "}
          <span>Суралцахуй · Бүтээлч байдал · Ногоон хөгжил</span>
        </footer>
      </main>
      {editor && (
        <div className="overlay" onClick={() => !busy && setEditor(false)}>
          <section
            className="modal edit-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Материал нэмэх"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <h2>{editing ? "Материал засах" : "Шинэ материал"}</h2>
                <p>Өөрийн зураг, файл, холбоосоо байршуулна.</p>
              </div>
              <button
                className="icon-btn"
                aria-label="Хаах"
                onClick={() => !busy && setEditor(false)}
              >
                <X />
              </button>
            </div>
            <form onSubmit={save}>
              <label>
                Гарчиг{" "}
                <input
                  required
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Жишээ: Миний хичээлийн фото цомог"
                />
              </label>
              {people.length > 0 && (
                <label>
                  Хүн{" "}
                  <select
                    value={cardPerson}
                    onChange={(e) => setCardPerson(e.target.value)}
                  >
                    <option value="">Сонгоогүй</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Ангилал{" "}
                <select value={cat} onChange={(e) => setCat(e.target.value)}>
                  {cats.map((c) => (
                    <option key={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Тайлбар{" "}
                <textarea
                  rows={3}
                  maxLength={4000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Материалын тухай товч тайлбар..."
                />
              </label>
              <label>
                Веб холбоос{" "}
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://... (заавал биш)"
                />
              </label>
              <label>Зураг, видео, файл</label>
              <div
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!busy) addFiles(e.dataTransfer.files);
                }}
              >
                <Upload size={28} />
                <b>Файл энд чирж оруулах</b>
                <span>эсвэл төхөөрөмжөөс сонгоно уу</span>
                <button
                  className="quiet"
                  type="button"
                  disabled={busy}
                  onClick={() => input.current?.click()}
                >
                  Файл сонгох
                </button>
                <input
                  ref={input}
                  type="file"
                  multiple
                  hidden
                  disabled={busy}
                  onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <small>
                  1000 хүртэл файл · Нэг файл 5 GB хүртэл · Нийт хэмжээний
                  тогтмол хязгааргүй
                </small>
              </div>
              {(editing?.files || [])
                .filter((f) => !removed.includes(f.key))
                .map((f) => (
                  <div className="attached" key={f.key}>
                    <FileText size={18} />
                    <span>{f.name}</span>
                    <small>{size(f.size)}</small>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Хавсралт хасах"
                      onClick={() => setRemoved([...removed, f.key])}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              {files.map((f, i) => (
                <div className="attached" key={i}>
                  <FileText size={18} />
                  <span>{f.name}</span>
                  <small>{size(f.size)}</small>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Файл хасах"
                    onClick={() => setFiles(files.filter((_, k) => k !== i))}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              {busy && (
                <div className="upload-progress">
                  <b>{uploadStatus}</b>
                  <progress max={100} value={uploadPercent} />
                  <span>{uploadPercent}%</span>
                </div>
              )}
              {formError && (
                <p className="error" role="alert">
                  {formError}
                </p>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="quiet"
                  disabled={busy}
                  onClick={() => setEditor(false)}
                >
                  Болих
                </button>
                <button className="primary" disabled={busy} type="submit">
                  {busy ? "Хадгалж байна..." : "Хадгалах"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {selected && (
        <div
          className="overlay"
          inert={!!preview}
          onClick={() => !busy && setSelected(null)}
        >
          <section
            className="modal detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="card-meta">
                  {selected.category}
                  {personOf(selected) && " · " + personOf(selected)?.name}
                </span>
                <h2>{selected.title}</h2>
              </div>
              <button
                className="icon-btn"
                aria-label="Хаах"
                onClick={() => setSelected(null)}
              >
                <X />
              </button>
            </div>
            {selected.description && (
              <p className="detail-description">{selected.description}</p>
            )}
            {selected.url && (
              <a
                className="primary"
                href={selected.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Link2 size={18} /> Холбоос нээх
              </a>
            )}
            <div className="attachments">
              {selected.files.map((f) => (
                <div className="attachment" key={f.key}>
                  {isImage(f) ? (
                    <button
                      className="image-preview"
                      onClick={() => setPreview(f)}
                    >
                      <img src={fileUrl(f, selected.id)} alt={f.name} />
                    </button>
                  ) : (
                    <button
                      className="file-preview"
                      onClick={() => setPreview(f)}
                    >
                      {(() => {
                        const Icon = fileIcon(f);
                        return <Icon size={35} />;
                      })()}
                      <span>
                        {f.name.split(".").pop()?.toUpperCase()} · Нээж үзэх
                      </span>
                    </button>
                  )}
                  <div className="attachment-foot">
                    <button
                      className="attachment-name"
                      onClick={() => setPreview(f)}
                    >
                      {f.name}
                      <small>{size(f.size)}</small>
                    </button>
                    <a
                      href={fileUrl(f, selected.id, true)}
                      aria-label={f.name + " татах"}
                    >
                      <Download size={20} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
            {editEnabled && (
              <div className="modal-actions">
                {confirm ? (
                  <>
                    <span>Материалыг бүрмөсөн устгах уу?</span>
                    <button className="quiet" onClick={() => setConfirm(false)}>
                      Болих
                    </button>
                    <button
                      className="danger"
                      disabled={busy}
                      onClick={deleteCard}
                    >
                      Устгах
                    </button>
                  </>
                ) : (
                  <>
                    <button className="quiet" onClick={() => setConfirm(true)}>
                      <Trash2 size={17} /> Устгах
                    </button>
                    <button
                      className="primary"
                      onClick={() => openEditor(selected)}
                    >
                      <Edit3 size={17} /> Засах
                    </button>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
      {preview && selected && (
        <FilePreview
          file={preview}
          files={selected.files}
          cardId={selected.id}
          onChange={setPreview}
          onClose={() => setPreview(null)}
        />
      )}
      {personForm && (
        <div className="overlay" onClick={() => !busy && setPersonForm(false)}>
          <section
            className="modal edit-modal"
            role="dialog"
            aria-modal="true"
            aria-label={editingPerson ? "Хүн засах" : "Хүн нэмэх"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <h2>{editingPerson ? "Хүн засах" : "Хүн нэмэх"}</h2>
                <p>Хүн бүр өөрийн материалын сантай байна.</p>
              </div>
              <button
                className="icon-btn"
                aria-label="Хаах"
                onClick={() => !busy && setPersonForm(false)}
              >
                <X />
              </button>
            </div>
            <form onSubmit={savePerson}>
              <label>
                Нэр
                <input
                  required
                  autoFocus
                  maxLength={MAX_PERSON_NAME}
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Жишээ: Бат-Эрдэнэ"
                />
              </label>
              {personError && (
                <p className="error" role="alert">
                  {personError}
                </p>
              )}
              {confirmPerson ? (
                <div className="modal-actions">
                  <span>
                    Энэ хүнийг устгах уу? Материалууд нь «Бүх хүн» хэсэгт
                    үлдэнэ.
                  </span>
                  <button
                    type="button"
                    className="quiet"
                    disabled={busy}
                    onClick={() => setConfirmPerson(false)}
                  >
                    Болих
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={busy}
                    onClick={deletePerson}
                  >
                    Устгах
                  </button>
                </div>
              ) : (
                <div className="modal-actions">
                  {editingPerson && (
                    <button
                      type="button"
                      className="quiet"
                      disabled={busy}
                      onClick={() => setConfirmPerson(true)}
                    >
                      <Trash2 size={17} /> Устгах
                    </button>
                  )}
                  <button className="primary" disabled={busy} type="submit">
                    {busy ? "Хадгалж байна..." : "Хадгалах"}
                  </button>
                </div>
              )}
            </form>
          </section>
        </div>
      )}
      {loginOpen && (
        <div className="overlay" onClick={() => setLoginOpen(false)}>
          <section
            className="modal edit-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-head">
              <div>
                <h2>ReTeach Studio-д нэвтрэх</h2>
                <p>Эзэмшигчийн эсвэл үзэгчийн нууц үгийг оруулна уу.</p>
              </div>
              <button
                className="icon-btn"
                onClick={() => setLoginOpen(false)}
                aria-label="Хаах"
              >
                <X />
              </button>
            </div>
            <form onSubmit={login}>
              <label>
                Нууц үг
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              {loginError && <p className="error">{loginError}</p>}
              <button type="submit" className="primary">
                Нэвтрэх
              </button>
            </form>
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={19} />
          {toast}
        </div>
      )}
    </div>
  );
}
