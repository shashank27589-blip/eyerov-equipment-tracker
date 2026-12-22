import React, { useEffect, useState, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import {
  Boxes,
  CircleCheck,
  Wrench,
  Power,
  Plus,
  LogOut,
  Pencil,
  Trash2,
  Search,
} from "lucide-react";
import { Brand } from "./main";
import { api, errorText } from "./api";
const statuses = ["Operational", "Under Maintenance", "Offline"];
const types = [
  "Underwater ROV",
  "Camera",
  "Sonar",
  "Thruster",
  "Sensor",
  "Control Unit",
  "Other",
];
const icons = [Boxes, CircleCheck, Wrench, Power];
function Choices({ values, ...props }) {
  return (
    <select {...props}>
      {values.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
function Editor({ item, close, saved, fail }) {
  const dialog = useRef();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (!item.remove && !data.name.trim())
      return setError("Name cannot be blank");
    setBusy(true);
    try {
      const path = "/equipment/" + item._id;
      if (item.remove) await api.delete(path);
      else if (item._id) await api.put(path, data);
      else await api.post("/equipment", data);
      saved(item.remove ? "Equipment deleted" : "Equipment saved");
    } catch (err) {
      if (err.response?.status === 401) fail(err);
      else setError(errorText(err));
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="panel"
      aria-labelledby="title"
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <form onSubmit={submit}>
        <h2 id="title">
          {item.remove ? "Delete" : item._id ? "Edit" : "Add"} equipment
        </h2>
        {item.remove ? (
          <p>Delete {item.name}? This cannot be undone.</p>
        ) : (
          <>
            <label>
              Equipment name
              <input
                name="name"
                required
                maxLength={80}
                defaultValue={item.name}
              />
            </label>
            <label>
              Type
              <Choices name="type" values={types} defaultValue={item.type} />
            </label>
            <label>
              Status
              <Choices
                name="status"
                values={statuses}
                defaultValue={item.status}
              />
            </label>
          </>
        )}
        <div role="alert">{error}</div>
        <div className="flex justify-end gap-3 mt-6">
          <button disabled={busy} type="button" onClick={close}>
            Cancel
          </button>
          <button
            disabled={busy}
            className={item.remove ? "danger" : "primary"}
          >
            {busy ? "Working…" : item.remove ? "Delete" : "Save"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
export default function Dashboard({ user, token, logout }) {
  const [items, setItems] = useState(null);
  const [live, setLive] = useState(false);
  const [item, setItem] = useState();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All types");
  const [status, setStatus] = useState("All statuses");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const version = useRef(0);
  function fail(err) {
    if (err.response?.status === 401) logout("Session expired");
    else setError(errorText(err));
  }
  const refresh = useCallback(async () => {
    const id = ++version.current;
    try {
      const { data } = await api.get("/equipment");
      if (id === version.current) {
        setItems(data);
        setError("");
      }
    } catch (err) {
      if (id === version.current) fail(err);
    }
  }, [token]);
  useEffect(() => {
    refresh();
    const socket = io(
      import.meta.env.VITE_API_URL === "/api"
        ? window.location.origin
        : import.meta.env.VITE_SOCKET_URL || "http://localhost:4000",
      { auth: { token }, transports: ["websocket"] },
    );
    socket.on("connect", () => {
      setLive(true);
      refresh();
    });
    socket.on("disconnect", (reason) => {
      setLive(false);
      if (reason === "io server disconnect") logout("Session expired");
    });
    socket.on("connect_error", (err) => {
      setLive(false);
      if (err.message === "Unauthorized") logout("Session expired");
    });
    for (const action of ["created", "updated", "deleted"])
      socket.on("equipment:" + action, refresh);
    return () => {
      version.current++;
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token, refresh]);
  useEffect(() => {
    const timer = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(timer);
  }, [notice]);
  const visible = items?.filter(
    (i) =>
      i.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (type === "All types" || type === i.type) &&
      (status === "All statuses" || status === i.status),
  );
  return (
    <>
      <header>
        <div className="wrap flex items-center gap-4">
          <Brand />
          <span
            className={
              "ml-auto " + (live ? "text-teal-300" : "text-orange-300")
            }
          >
            ● {live ? "Live" : "Disconnected"}
          </span>
          <span className="hidden sm:block">{user.name}</span>
          <button aria-label="Log out" onClick={() => logout()}>
            <LogOut />
          </button>
        </div>
      </header>
      <main className="wrap py-9">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <small>FLEET OVERVIEW</small>
            <h1>Equipment dashboard</h1>
          </div>
          <button className="primary" onClick={() => setItem({})}>
            <Plus />
            Add equipment
          </button>
        </div>
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-7">
          {["Total Equipment", ...statuses].map((s, n) => {
            const Icon = icons[n];
            return (
              <article key={s}>
                <Icon className={"tone" + n} />
                <p>{s}</p>
                <b data-count={s}>
                  {items
                    ? n
                      ? items.filter((i) => i.status === s).length
                      : items.length
                    : "—"}
                </b>
              </article>
            );
          })}
        </section>
        {error && (
          <div role="alert">
            {error}
            <button onClick={refresh}>Retry</button>
          </div>
        )}
        <section className="card">
          <div className="flex flex-wrap gap-3 p-5">
            <div className="relative grow">
              <Search className="absolute left-3 top-3" />
              <input
                aria-label="Search"
                style={{ paddingLeft: 40 }}
                placeholder="Search equipment"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <Choices
              aria-label="Filter type"
              values={["All types", ...types]}
              value={type}
              onChange={(e) => setType(e.target.value)}
            />
            <Choices
              aria-label="Filter status"
              values={["All statuses", ...statuses]}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
            <button
              onClick={() => {
                setQuery("");
                setType("All types");
                setStatus("All statuses");
              }}
            >
              Clear filters
            </button>
          </div>
          <table>
            <thead>
              <tr>
                {["Equipment", "Type", "Status", "Last updated", "Actions"].map(
                  (s) => (
                    <th key={s}>{s}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visible?.map((i) => (
                <tr key={i._id}>
                  <td>{i.name}</td>
                  <td>{i.type}</td>
                  <td>
                    <span
                      className={
                        "badge tone" + (statuses.indexOf(i.status) + 1)
                      }
                    >
                      ● {i.status}
                    </span>
                  </td>
                  <td>
                    {new Date(i.updatedAt).toLocaleString("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                  <td>
                    <button
                      aria-label={"Edit " + i.name}
                      onClick={() => setItem(i)}
                    >
                      <Pencil />
                    </button>
                    <button
                      aria-label={"Delete " + i.name}
                      onClick={() => setItem({ ...i, remove: true })}
                    >
                      <Trash2 />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visible?.length && (
            <p className="p-8 text-center">
              {items
                ? "No equipment found"
                : error
                  ? "Data unavailable"
                  : "Loading equipment…"}
            </p>
          )}
        </section>
      </main>
      {notice && <aside role="status">{notice}</aside>}
      {item && (
        <Editor
          item={item}
          close={() => setItem(null)}
          fail={fail}
          saved={(msg) => {
            setItem(null);
            setNotice(msg);
            refresh();
          }}
        />
      )}
    </>
  );
}
