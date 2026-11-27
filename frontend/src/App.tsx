import { useEffect, useState } from "react";
import backend, { backendUrl } from "./backend";

type User = { email: string };

function App() {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    backend
      .get("/me")
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null));
  }, []);

  if (user === undefined) return null;

  return (
    <div className="p-8">
      {user ? (
        <form method="post" action={`${backendUrl}/logout`} className="flex items-center gap-4">
          <span>Signed in as {user.email}</span>
          <button className="rounded bg-black px-3 py-1 text-white">Log out</button>
        </form>
      ) : (
        <a href={`${backendUrl}/login`} className="rounded bg-black px-3 py-1 text-white">
          Log in
        </a>
      )}
    </div>
  );
}

export default App;
