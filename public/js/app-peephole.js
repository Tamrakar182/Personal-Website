(() => {
    const log = document.getElementById("log");
    const title = document.getElementById("call-title");
    const body = document.getElementById("call-body");
    const LIMIT = 7;

    const calls = {
        posts: {
            kind: "rest", type: "GET", status: 200, path: "/posts/1", time: 230,
            body: { userId: 1, id: 1, title: "Hello from the sample app", tags: ["first", "demo"], published: true }
        },
        countries: {
            kind: "graphql", type: "GraphQL", status: 200, path: "Countries", time: 311,
            body: { data: { countries: [{ code: "NP", name: "Nepal", capital: "Kathmandu" }, { code: "JP", name: "Japan", capital: "Tokyo" }] } }
        },
        chat: {
            kind: "ws", type: "WS", status: 101, path: "echo.websocket.org", time: 84,
            body: { sent: { text: "Anyone there?" }, received: { text: "Anyone there?" } }
        },
        broken: {
            kind: "rest", type: "GET", status: 404, path: "/missing", time: 127,
            body: { error: "Not found", path: "/missing", retry: false }
        }
    };

    function highlight(value) {
        const parts = JSON.stringify(value, null, 2).split(/("(?:[^"\\]|\\.)*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?)/);
        return parts.map((part, index) => {
            if (index % 2 === 0) return part;
            const token = document.createElement("span");
            token.textContent = part;
            if (part.endsWith(":")) token.className = "key";
            else if (part.startsWith('"')) token.className = "string";
            else token.className = /^[tfn]/.test(part) ? "word" : "number";
            return token;
        });
    }

    function cell(text, className = "") {
        const element = document.createElement("span");
        element.textContent = text;
        element.className = className;
        return element;
    }

    function show(row, call) {
        log.querySelectorAll("button").forEach((other) => other.setAttribute("aria-pressed", String(other === row)));
        title.textContent = `${call.type} ${call.path}`;
        body.replaceChildren(...(row.dataset.done ? highlight(call.body) : ["Waiting for the response…"]));
    }

    function record(call, delay) {
        const item = document.createElement("li");
        const row = document.createElement("button");
        const status = cell("···", "waiting");
        const time = cell("");
        row.type = "button";
        row.dataset.kind = call.kind;
        row.append(cell(call.type), status, cell(call.path), time);
        row.addEventListener("click", () => show(row, call));
        item.append(row);
        log.prepend(item);
        while (log.children.length > LIMIT) log.lastElementChild.remove();

        const finish = () => {
            row.dataset.done = "true";
            status.textContent = call.status;
            status.className = call.status < 400 ? "ok" : "failed";
            time.textContent = `${call.time} ms`;
            if (row.getAttribute("aria-pressed") === "true") show(row, call);
        };
        if (delay) setTimeout(finish, delay);
        else finish();
        show(row, call);
    }

    ["chat", "broken", "posts", "countries"].forEach((name) => record(calls[name], 0));
    document.querySelectorAll("[data-call]").forEach((button) => {
        button.addEventListener("click", () => {
            const call = { ...calls[button.dataset.call] };
            call.time = Math.round(call.time * (0.8 + Math.random() * 0.5));
            record(call, call.time + 250);
        });
    });

    const tabs = [...document.querySelectorAll('[role="tab"]')];

    function select(tab) {
        tabs.forEach((other) => {
            const chosen = other === tab;
            other.setAttribute("aria-selected", String(chosen));
            other.tabIndex = chosen ? 0 : -1;
            document.getElementById(other.getAttribute("aria-controls")).hidden = !chosen;
        });
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => select(tab));
        tab.addEventListener("keydown", (event) => {
            const next = {
                ArrowDown: (index + 1) % tabs.length,
                ArrowUp: (index + tabs.length - 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1
            }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            tabs[next].focus();
            select(tabs[next]);
        });
    });
})();
