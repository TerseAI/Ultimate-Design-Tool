import { useEffect, useState } from "react";
import backend from "./backend";

function App() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    backend
      .get("/health")
      .then((res) => setStatus(JSON.stringify(res.data)))
      .catch((err) => setStatus(`error: ${err.message}`));
  }, []);

  return <p className="p-8 font-mono">Backend health: {status}</p>;
}

export default App;
