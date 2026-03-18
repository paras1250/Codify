const fetch = require('node-fetch');

async function testPiston() {
  const result = await fetch("http://localhost:2000/api/v2/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: "python",
      version: "3.10.0",
      files: [
        { name: "main.py", content: "import helper\nprint('Main:', input())\nhelper.run()" },
        { name: "helper.py", content: "def run():\n    print('Helper:', input())" }
      ],
      stdin: "input1\ninput2\n"
    })
  });
  console.log(await result.text());
}

testPiston();
