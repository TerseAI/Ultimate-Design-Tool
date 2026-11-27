import { useEffect, useState } from "react";
import backend, { backendUrl } from "@/backend";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import CanvasView from "@/CanvasView";
import Home from "@/Home";
import { userSchema, type User } from "@design-terse/schemas";

const canvasId = location.pathname.match(/^\/canvases\/([^/]+)\/?$/)?.[1];

function App() {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    backend
      .get("/me")
      .then((res) => setUser(userSchema.parse(res.data.user)))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (user === null) document.title = "Log In · Design Terse";
  }, [user]);

  if (user === undefined) return null;
  if (user) return canvasId ? <CanvasView id={canvasId} /> : <Home email={user.email} />;

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="text-xl font-semibold tracking-tight" translate="no">
              Design Terse
            </h1>
          </CardTitle>
          <CardDescription>Log in to create & open your canvases.</CardDescription>
        </CardHeader>
        <CardFooter className="pb-(--card-spacing)">
          <Button asChild size="lg" className="w-full max-sm:h-11">
            <a href={`${backendUrl}/login`}>Log In</a>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}

export default App;
