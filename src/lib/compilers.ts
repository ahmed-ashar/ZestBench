export type CompilerExample = {
  label: string;
  code: string;
  stdin?: string;
};

export type CompilerSpec = {
  slug: string;
  id: string;
  name: string;
  shortName: string;
  filename: string;
  version: string;
  accent: [string, string];
  judge0Id?: number;
  godboltCompiler?: string;
  wandboxCompiler?: string;
  codapiSandbox?: string;
  supportsBrowserSandbox?: boolean;
  examples: CompilerExample[];
};

export const COMPILER_NAV_LINKS: Array<{
  slug: string;
  shortName: string;
  accent: string;
}> = [
  { slug: "python-online-compiler", shortName: "Python", accent: "#2563eb" },
  { slug: "html-online-editor", shortName: "HTML/CSS/JS", accent: "#ea580c" },
  { slug: "sql-online-compiler", shortName: "SQL", accent: "#0d9488" },
  { slug: "javascript-online-compiler", shortName: "JavaScript", accent: "#ca8a04" },
  { slug: "typescript-online-compiler", shortName: "TypeScript", accent: "#2563eb" },
  { slug: "c-online-compiler", shortName: "C", accent: "#475569" },
  { slug: "cpp-online-compiler", shortName: "C++", accent: "#1d4ed8" },
  { slug: "java-online-compiler", shortName: "Java", accent: "#dc2626" },
  { slug: "csharp-online-compiler", shortName: "C#", accent: "#7c3aed" },
  { slug: "php-online-compiler", shortName: "PHP", accent: "#4f46e5" },
  { slug: "go-online-compiler", shortName: "Go", accent: "#0284c7" },
  { slug: "rust-online-compiler", shortName: "Rust", accent: "#c2410c" },
  { slug: "swift-online-compiler", shortName: "Swift", accent: "#ea580c" },
  { slug: "kotlin-online-compiler", shortName: "Kotlin", accent: "#9333ea" },
  { slug: "ruby-online-compiler", shortName: "Ruby", accent: "#e11d48" },
  { slug: "r-online-compiler", shortName: "R", accent: "#2563eb" },
  { slug: "scala-online-compiler", shortName: "Scala", accent: "#dc2626" },
  { slug: "dart-online-compiler", shortName: "Dart", accent: "#0284c7" },
];

export const CODE_COMPILERS: Record<string, CompilerSpec> = {
  "python-online-compiler": {
    slug: "python-online-compiler",
    id: "python",
    name: "Python Online Compiler",
    shortName: "Python",
    filename: "main.py",
    version: "Python 3.12",
    accent: ["#2563eb", "#3b82f6"],
    judge0Id: 100,
    godboltCompiler: "python312",
    wandboxCompiler: "cpython-3.12.16",
    codapiSandbox: "python",
    examples: [
      {
        label: "Hello & Fibonacci",
        code: `# ZestBench Python 3.12 Compiler
def fibonacci(n):
    seq = [0, 1]
    while len(seq) < n:
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

print("Hello from ZestBench Python!")
print("First 10 Fibonacci numbers:", fibonacci(10))
`,
      },
      {
        label: "List Comprehension",
        code: `words = ["zestbench", "python", "compiler", "browser", "studio"]
summary = {w: len(w) for w in words if len(w) >= 6}

for word, length in sorted(summary.items(), key=lambda x: -x[1]):
    print(f"{word:>10} -> {length} chars")
`,
      },
      {
        label: "Interactive Input",
        stdin: "Ayesha\n2026\n",
        code: `name = input().strip()
year = int(input().strip())
print(f"Welcome, {name}! Building cool things in {year}.")
`,
      },
    ],
  },
  "javascript-online-compiler": {
    slug: "javascript-online-compiler",
    id: "javascript",
    name: "JavaScript Online Compiler",
    shortName: "JavaScript",
    filename: "main.js",
    version: "Browser JS / Node 22",
    accent: ["#ca8a04", "#eab308"],
    judge0Id: 102,
    wandboxCompiler: "nodejs-20.17.0",
    codapiSandbox: "js",
    supportsBrowserSandbox: true,
    examples: [
      {
        label: "Array Pipelines",
        code: `// ZestBench JavaScript Compiler
const tools = [
  { name: "JSON Formatter", category: "Dev", ms: 4 },
  { name: "PDF Merger", category: "PDF", ms: 18 },
  { name: "Mesh Gradient", category: "CSS", ms: 2 },
];

const totalMs = tools.reduce((sum, t) => sum + t.ms, 0);
console.log("Tools loaded:", tools.map((t) => t.name).join(", "));
console.log("Average startup:", (totalMs / tools.length).toFixed(1), "ms");
`,
      },
      {
        label: "Async & Promises",
        code: `const delay = (ms, value) =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

async function main() {
  console.log("Running async tasks...");
  const results = await Promise.all([
    delay(20, "Task A done"),
    delay(10, "Task B done"),
  ]);
  console.log(results);
}

main();
`,
      },
      {
        label: "Prime Finder",
        code: `function primesUpTo(limit) {
  const primes = [];
  for (let n = 2; n <= limit; n++) {
    if (primes.every((p) => n % p !== 0)) primes.push(n);
  }
  return primes;
}

console.log("Primes <= 50:", primesUpTo(50).join(", "));
`,
      },
    ],
  },
  "typescript-online-compiler": {
    slug: "typescript-online-compiler",
    id: "typescript",
    name: "TypeScript Online Compiler",
    shortName: "TypeScript",
    filename: "main.ts",
    version: "TypeScript 5.6",
    accent: ["#2563eb", "#0284c7"],
    judge0Id: 101,
    wandboxCompiler: "typescript-5.6.2",
    codapiSandbox: "typescript",
    examples: [
      {
        label: "Typed Interfaces",
        code: `interface Project {
  name: string;
  tools: number;
  tags: string[];
}

function summarize(p: Project): string {
  return \`\${p.name} ships \${p.tools} tools (\${p.tags.join(", ")})\`;
}

const app: Project = {
  name: "ZestBench",
  tools: 57,
  tags: ["CSS", "Dev", "PDF", "Compilers"],
};

console.log(summarize(app));
`,
      },
      {
        label: "Generics Helper",
        code: `function groupBy<T, K extends string>(items: T[], keyFn: (item: T) => K): Record<K, T[]> {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    (acc[key] ??= []).push(item);
    return acc;
  }, {} as Record<K, T[]>);
}

const nums = [1, 2, 3, 4, 5, 6];
console.log(groupBy(nums, (n) => (n % 2 === 0 ? "even" : "odd")));
`,
      },
      {
        label: "Discriminated Union",
        code: `type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function divide(a: number, b: number): Result<number> {
  if (b === 0) return { ok: false, error: "Division by zero" };
  return { ok: true, data: a / b };
}

for (const res of [divide(42, 7), divide(10, 0)]) {
  console.log(res.ok ? \`Value: \${res.data}\` : \`Error: \${res.error}\`);
}
`,
      },
    ],
  },
  "c-online-compiler": {
    slug: "c-online-compiler",
    id: "c",
    name: "C Online Compiler",
    shortName: "C",
    filename: "main.c",
    version: "GCC 14.1",
    accent: ["#475569", "#64748b"],
    judge0Id: 103,
    godboltCompiler: "cg141",
    wandboxCompiler: "gcc-13.2.0-c",
    codapiSandbox: "c",
    examples: [
      {
        label: "Hello & Loops",
        code: `#include <stdio.h>

int main(void) {
    printf("Hello from ZestBench C (GCC 14)!\\n");
    int sum = 0;
    for (int i = 1; i <= 10; i++) {
        sum += i;
    }
    printf("Sum of 1..10 = %d\\n", sum);
    return 0;
}
`,
      },
      {
        label: "Pointers & Swap",
        code: `#include <stdio.h>

void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void) {
    int x = 15, y = 42;
    printf("Before: x=%d, y=%d\\n", x, y);
    swap(&x, &y);
    printf("After:  x=%d, y=%d\\n", x, y);
    return 0;
}
`,
      },
      {
        label: "Read Stdin",
        stdin: "12 30\n",
        code: `#include <stdio.h>

int main(void) {
    int a = 0, b = 0;
    if (scanf("%d %d", &a, &b) == 2) {
        printf("%d + %d = %d\\n", a, b, a + b);
    }
    return 0;
}
`,
      },
    ],
  },
  "cpp-online-compiler": {
    slug: "cpp-online-compiler",
    id: "cpp",
    name: "C++ Online Compiler",
    shortName: "C++",
    filename: "main.cpp",
    version: "G++ 14.1",
    accent: ["#1d4ed8", "#2563eb"],
    judge0Id: 105,
    godboltCompiler: "g141",
    wandboxCompiler: "gcc-13.2.0",
    codapiSandbox: "cpp",
    examples: [
      {
        label: "Vectors & Sort",
        code: `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> nums = {42, 7, 19, 3, 28, 11};
    std::sort(nums.begin(), nums.end());

    std::cout << "Sorted values: ";
    for (int n : nums) std::cout << n << " ";
    std::cout << "\\n";
    return 0;
}
`,
      },
      {
        label: "Class & Methods",
        code: `#include <iostream>
#include <string>

struct Developer {
    std::string name;
    int repos;
    void greet() const {
        std::cout << name << " maintains " << repos << " repositories.\\n";
    }
};

int main() {
    Developer dev{"ZestBench", 12};
    dev.greet();
    return 0;
}
`,
      },
      {
        label: "Read Stdin",
        stdin: "ZestBench\n",
        code: `#include <iostream>
#include <string>

int main() {
    std::string word;
    std::getline(std::cin, word);
    std::cout << "Hello, " << word << "!\\n";
    return 0;
}
`,
      },
    ],
  },
  "java-online-compiler": {
    slug: "java-online-compiler",
    id: "java",
    name: "Java Online Compiler",
    shortName: "Java",
    filename: "Main.java",
    version: "JDK 17",
    accent: ["#dc2626", "#f97316"],
    judge0Id: 91,
    godboltCompiler: "java2102",
    wandboxCompiler: "openjdk-jdk-22+36",
    codapiSandbox: "java",
    examples: [
      {
        label: "Hello & Streams",
        code: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> nums = List.of(2, 4, 6, 8, 10);
        int sum = nums.stream().mapToInt(Integer::intValue).sum();
        System.out.println("Hello from ZestBench Java!");
        System.out.println("Numbers: " + nums);
        System.out.println("Sum: " + sum);
    }
}
`,
      },
      {
        label: "HashMap Counter",
        code: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        String text = "java online compiler java tools";
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String w : text.split(" ")) {
            counts.merge(w, 1, Integer::sum);
        }
        counts.forEach((k, v) -> System.out.println(k + " -> " + v));
    }
}
`,
      },
      {
        label: "Scanner Input",
        stdin: "Hamza\n",
        code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.hasNextLine() ? sc.nextLine() : "World";
        System.out.println("Hello, " + name + "!");
    }
}
`,
      },
    ],
  },
  "csharp-online-compiler": {
    slug: "csharp-online-compiler",
    id: "csharp",
    name: "C# Online Compiler",
    shortName: "C#",
    filename: "Program.cs",
    version: "C# (Mono)",
    accent: ["#7c3aed", "#8b5cf6"],
    judge0Id: 51,
    godboltCompiler: "dotnet90csharpcoreclr",
    wandboxCompiler: "mono-6.12.0.199",
    examples: [
      {
        label: "Hello & LINQ",
        code: `using System;
using System.Linq;

class Program {
    static void Main() {
        int[] scores = { 85, 92, 78, 96, 88 };
        Console.WriteLine("Hello from ZestBench C#!");
        Console.WriteLine($"Max: {scores.Max()}, Avg: {scores.Average():F1}");
    }
}
`,
      },
      {
        label: "Fibonacci",
        code: `using System;

class Program {
    static void Main() {
        int a = 0, b = 1;
        for (int i = 0; i < 10; i++) {
            Console.Write(a + (i < 9 ? ", " : "\\n"));
            int next = a + b;
            a = b;
            b = next;
        }
    }
}
`,
      },
      {
        label: "Console Input",
        stdin: "ZestBench\n",
        code: `using System;

class Program {
    static void Main() {
        string name = Console.ReadLine() ?? "Developer";
        Console.WriteLine($"Welcome to {name} C# Studio!");
    }
}
`,
      },
    ],
  },
  "php-online-compiler": {
    slug: "php-online-compiler",
    id: "php",
    name: "PHP Online Compiler",
    shortName: "PHP",
    filename: "index.php",
    version: "PHP 8.3",
    accent: ["#4f46e5", "#6366f1"],
    judge0Id: 98,
    wandboxCompiler: "php-8.3.12",
    codapiSandbox: "php",
    examples: [
      {
        label: "Associative Arrays",
        code: `<?php
$stack = [
    "workbench" => "ZestBench",
    "php" => PHP_VERSION,
    "mode" => "Instant Execution",
];

foreach ($stack as $k => $v) {
    echo strtoupper($k) . ": " . $v . PHP_EOL;
}
`,
      },
      {
        label: "JSON & Array Map",
        code: `<?php
$prices = [19, 49, 99];
$discounted = array_map(fn($p) => round($p * 0.8, 2), $prices);
echo json_encode(["original" => $prices, "sale" => $discounted], JSON_PRETTY_PRINT) . PHP_EOL;
`,
      },
      {
        label: "Read Stdin",
        stdin: "Lahore\n",
        code: `<?php
$city = trim(fgets(STDIN));
echo "Greetings from {$city}!" . PHP_EOL;
`,
      },
    ],
  },
  "go-online-compiler": {
    slug: "go-online-compiler",
    id: "go",
    name: "Go Online Compiler",
    shortName: "Go",
    filename: "main.go",
    version: "Go 1.23",
    accent: ["#0284c7", "#06b6d4"],
    judge0Id: 107,
    godboltCompiler: "gl1238",
    wandboxCompiler: "go-1.27.4",
    codapiSandbox: "go",
    examples: [
      {
        label: "Hello & Slices",
        code: `package main

import (
	"fmt"
	"strings"
)

func main() {
	langs := []string{"Go", "Rust", "Python", "TypeScript"}
	fmt.Println("Hello from ZestBench Go!")
	fmt.Println("Languages:", strings.Join(langs, " · "))
}
`,
      },
      {
        label: "Goroutines & Channels",
        code: `package main

import "fmt"

func square(n int, ch chan<- int) {
	ch <- n * n
}

func main() {
	ch := make(chan int, 4)
	for _, n := range []int{2, 4, 6, 8} {
		go square(n, ch)
	}
	sum := 0
	for i := 0; i < 4; i++ {
		sum += <-ch
	}
	fmt.Println("Sum of squares:", sum)
}
`,
      },
      {
        label: "Read Stdin",
        stdin: "Gopher\n",
        code: `package main

import "fmt"

func main() {
	var name string
	fmt.Scanln(&name)
	fmt.Printf("Hello, %s!\\n", name)
}
`,
      },
    ],
  },
  "rust-online-compiler": {
    slug: "rust-online-compiler",
    id: "rust",
    name: "Rust Online Compiler",
    shortName: "Rust",
    filename: "main.rs",
    version: "Rust 1.85",
    accent: ["#c2410c", "#ea580c"],
    judge0Id: 108,
    godboltCompiler: "r1850",
    wandboxCompiler: "rust-1.100.0",
    codapiSandbox: "rust",
    examples: [
      {
        label: "Iterators & Fold",
        code: `fn main() {
    let nums = vec![1, 2, 3, 4, 5, 6];
    let even_squares: Vec<i32> = nums
        .iter()
        .filter(|&&x| x % 2 == 0)
        .map(|&x| x * x)
        .collect();

    println!("Hello from ZestBench Rust!");
    println!("Even squares: {:?}", even_squares);
}
`,
      },
      {
        label: "Pattern Matching",
        code: `enum Status {
    Ok(u32),
    Err(&'static str),
}

fn describe(s: Status) {
    match s {
        Status::Ok(code) => println!("Success with code {}", code),
        Status::Err(msg) => println!("Error: {}", msg),
    }
}

fn main() {
    describe(Status::Ok(200));
    describe(Status::Err("Timeout"));
}
`,
      },
      {
        label: "Read Stdin",
        stdin: "Rustacean\n",
        code: `use std::io;

fn main() {
    let mut input = String::new();
    io::stdin().read_line(&mut input).unwrap();
    println!("Hello, {}!", input.trim());
}
`,
      },
    ],
  },
  "swift-online-compiler": {
    slug: "swift-online-compiler",
    id: "swift",
    name: "Swift Online Compiler",
    shortName: "Swift",
    filename: "main.swift",
    version: "Swift 5.2",
    accent: ["#ea580c", "#f97316"],
    judge0Id: 83,
    godboltCompiler: "swift603",
    wandboxCompiler: "swift-6.0.1",
    examples: [
      {
        label: "Structs & Map",
        code: `struct Tool {
    let name: String
    let fast: Bool
}

let items = [
    Tool(name: "Swift Compiler", fast: true),
    Tool(name: "SQL Studio", fast: true),
]

for item in items {
    print("\\(item.name) — ready: \\(item.fast)")
}
`,
      },
      {
        label: "Factorial",
        code: `func factorial(_ n: Int) -> Int {
    return n <= 1 ? 1 : n * factorial(n - 1)
}

for i in 1...7 {
    print("\\(i)! = \\(factorial(i))")
}
`,
      },
      {
        label: "Read Stdin",
        stdin: "Swift\n",
        code: `if let line = readLine() {
    print("Hello from \\(line)!")
}
`,
      },
    ],
  },
  "kotlin-online-compiler": {
    slug: "kotlin-online-compiler",
    id: "kotlin",
    name: "Kotlin Online Compiler",
    shortName: "Kotlin",
    filename: "Main.kt",
    version: "Kotlin 2.1",
    accent: ["#9333ea", "#a855f7"],
    judge0Id: 111,
    godboltCompiler: "kotlinc2120",
    examples: [
      {
        label: "Data Classes",
        code: `data class User(val name: String, val score: Int)

fun main() {
    val players = listOf(User("Ali", 95), User("Sara", 99), User("Omar", 88))
    val top = players.maxByOrNull { it.score }
    println("Hello from ZestBench Kotlin!")
    println("Top player: $top")
}
`,
      },
      {
        label: "When Expression",
        code: `fun classify(n: Int): String = when {
    n % 15 == 0 -> "FizzBuzz"
    n % 3 == 0 -> "Fizz"
    n % 5 == 0 -> "Buzz"
    else -> "$n"
}

fun main() {
    println((1..15).joinToString(", ") { classify(it) })
}
`,
      },
      {
        label: "Read Stdin",
        stdin: "Kotlin\n",
        code: `fun main() {
    val name = readlnOrNull() ?: "World"
    println("Hello, $name!")
}
`,
      },
    ],
  },
  "ruby-online-compiler": {
    slug: "ruby-online-compiler",
    id: "ruby",
    name: "Ruby Online Compiler",
    shortName: "Ruby",
    filename: "main.rb",
    version: "Ruby 2.7",
    accent: ["#e11d48", "#f43f5e"],
    judge0Id: 72,
    godboltCompiler: "ruby3314",
    wandboxCompiler: "ruby-4.0.2",
    codapiSandbox: "ruby",
    examples: [
      {
        label: "Blocks & Enumerables",
        code: `puts "Hello from ZestBench Ruby!"
squares = (1..8).map { |n| n * n }
puts "Squares: #{squares.join(', ')}"
puts "Sum: #{squares.sum}"
`,
      },
      {
        label: "Word Frequency",
        code: `sentence = "ruby is expressive and ruby is fun"
freq = sentence.split.tally
freq.each { |word, count| puts "#{word}: #{count}" }
`,
      },
      {
        label: "Read Stdin",
        stdin: "Rubyist\n",
        code: `name = gets&.chomp || "World"
puts "Welcome, #{name}!"
`,
      },
    ],
  },
  "r-online-compiler": {
    slug: "r-online-compiler",
    id: "r",
    name: "R Online Compiler",
    shortName: "R",
    filename: "main.R",
    version: "R 4.4",
    accent: ["#2563eb", "#60a5fa"],
    judge0Id: 99,
    wandboxCompiler: "r-4.4.1",
    examples: [
      {
        label: "Summary Stats",
        code: `scores <- c(78, 85, 92, 88, 95, 91, 84)
cat("Hello from ZestBench R!\\n")
cat("Mean:", mean(scores), "\\n")
cat("Median:", median(scores), "\\n")
cat("SD:", round(sd(scores), 2), "\\n")
`,
      },
      {
        label: "Data Frame",
        code: `df <- data.frame(
  tool = c("Python", "SQL", "R", "Rust"),
  users = c(1200, 940, 480, 620)
)
df$share <- round(df$users / sum(df$users) * 100, 1)
print(df)
`,
      },
      {
        label: "Sequence & Matrix",
        code: `m <- matrix(1:9, nrow = 3, byrow = TRUE)
print(m)
cat("Row sums:", rowSums(m), "\\n")
`,
      },
    ],
  },
  "scala-online-compiler": {
    slug: "scala-online-compiler",
    id: "scala",
    name: "Scala Online Compiler",
    shortName: "Scala",
    filename: "Main.scala",
    version: "Scala 3.4",
    accent: ["#dc2626", "#ef4444"],
    judge0Id: 112,
    godboltCompiler: "scalac352",
    wandboxCompiler: "scala-3.5.1",
    examples: [
      {
        label: "Functional Lists",
        code: `@main def hello(): Unit =
  val nums = List(1, 2, 3, 4, 5, 6)
  val doubled = nums.filter(_ % 2 == 0).map(_ * 10)
  println("Hello from ZestBench Scala 3!")
  println(s"Result: \${doubled.mkString(", ")}")
`,
      },
      {
        label: "Case Class Match",
        code: `case class Item(name: String, price: Double)

@main def run(): Unit =
  val cart = List(Item("Keyboard", 79.0), Item("Mouse", 49.0))
  val total = cart.map(_.price).sum
  println(f"Items: \${cart.size}, Total: $$\${total}%.2f")
`,
      },
      {
        label: "Fibonacci LazyList",
        code: `@main def fib(): Unit =
  lazy val fibs: LazyList[Int] = 0 #:: 1 #:: fibs.zip(fibs.tail).map(_ + _)
  println(fibs.take(10).mkString(", "))
`,
      },
    ],
  },
  "dart-online-compiler": {
    slug: "dart-online-compiler",
    id: "dart",
    name: "Dart Online Compiler",
    shortName: "Dart",
    filename: "main.dart",
    version: "Dart 2.19",
    accent: ["#0284c7", "#38bdf8"],
    judge0Id: 90,
    godboltCompiler: "dart354",
    examples: [
      {
        label: "Collections & Spread",
        code: `void main() {
  final core = ['Dart', 'Flutter', 'Web'];
  final all = [...core, 'ZestBench'];
  print('Hello from ZestBench Dart!');
  print('Stack: \${all.join(' · ')}');
}
`,
      },
      {
        label: "Classes & Getters",
        code: `class Rect {
  final double w, h;
  Rect(this.w, this.h);
  double get area => w * h;
}

void main() {
  final r = Rect(12.5, 8.0);
  print('Area: \${r.area}');
}
`,
      },
      {
        label: "Map Transform",
        code: `void main() {
  final scores = {'Ali': 92, 'Zara': 98, 'Bilal': 87};
  scores.forEach((k, v) => print('\$k -> \$v'));
}
`,
      },
    ],
  },
};

export function getCompilerBySlug(slug: string): CompilerSpec | undefined {
  return CODE_COMPILERS[slug];
}
