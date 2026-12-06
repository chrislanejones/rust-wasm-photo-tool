// The playground's entry. `./isolate` MUST stay the first import: it swaps the
// storage before any store module is evaluated (see isolate.ts).
import "./isolate";
import React from "react";
import ReactDOM from "react-dom/client";
import "../../styles.css";
import { Playground } from "./Playground";
import { initialFromUrl } from "./model";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Playground initial={initialFromUrl(window.location.search)} />
  </React.StrictMode>,
);
