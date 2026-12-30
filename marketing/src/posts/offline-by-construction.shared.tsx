/* The code samples of "The hotel Wi-Fi died", the same in every language. Their
 * comments are props; without any, they are in English. */

export function SaveCode({ what = "pack first, then one write" }: { what?: string }) {
  return (
    <pre className="post__code">
      <code>
        <span className="tok-c">{`// oplogPersistence.ts: ${what}`}</span>
        {"\n"}
        <span className="tok-k">const</span>
        {" DEBOUNCE_MS = 2000;\n"}
        <span className="tok-k">const</span>
        {" OPS_PER_FORCED_SAVE = 25;\n\n"}
        <span className="tok-k">const</span>
        {" frames = "}
        <span className="tok-k">await</span>
        {" tool.oplog_encoded_ops(fromOp, len);\n"}
        <span className="tok-k">const</span>
        {" png    = "}
        <span className="tok-k">await</span>
        {" tool.oplog_keyframe_png(0);\n\n"}
        <span className="tok-k">await</span>
        {" db.transaction("}
        <span className="tok-s">"rw"</span>
        {", db.opLogs, db.keyframes, db.oplogManifests, "}
        <span className="tok-k">async</span>
        {" () => {\n  "}
        <span className="tok-k">await</span>
        {" db.opLogs.put(chunk);\n  "}
        <span className="tok-k">await</span>
        {" db.keyframes.bulkPut(dueKeyframes);\n  "}
        <span className="tok-k">await</span>
        {" db.oplogManifests.put({ photoId, opCount: len, cursor, stale: false, … });\n});"}
      </code>
    </pre>
  );
}

export function LookCode({
  or = "or from the console:",
  found = "all written with the network off",
}: {
  or?: string;
  found?: string;
}) {
  return (
    <pre className="post__code">
      <code>
        <span className="tok-c">{`// DevTools → Application → IndexedDB, ${or}`}</span>
        {"\n"}
        <span className="tok-k">const</span>
        {" req = indexedDB.open("}
        <span className="tok-s">"image-horse"</span>
        {");\nreq.onsuccess = () => console.log([...req.result.objectStoreNames]);\n"}
        <span className="tok-c">
          {`// → opLogs, keyframes, oplogManifests, originals, … ${found}`}
        </span>
      </code>
    </pre>
  );
}
