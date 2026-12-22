// The playground's entry. `./isolate` MUST stay the first import: it swaps the
// storage before any store module is evaluated (see isolate.ts).
import "./isolate";
import React from "react";
import ReactDOM from "react-dom/client";
import "../../styles.css";
import { Playground } from "./Playground";
import { initialFromUrl } from "./model";

// `?strict=0` renders without StrictMode, whose dev-only second mount runs
// every effect twice: a lab that counts reads or checks where focus returns
// sees what a production build does.
const playground = <Playground initial={initialFromUrl(window.location.search)} />;
const strict = new URLSearchParams(window.location.search).get("strict") !== "0";
ReactDOM.createRoot(document.getElementById("root")!).render(
  strict ? <React.StrictMode>{playground}</React.StrictMode> : playground,
);
