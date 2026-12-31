// "squares" and "typo" were written for this page; the rest are copied from Z-Studio's examples.
export interface Sample {
  id: string;
  name: string;
  code: string;
  input?: string;
}

export const SAMPLES: Sample[] = [
  {
    id: "squares",
    name: "Squares",
    code: `start
  // Edit me. Everything updates as you type.
  fun square {
    arg = (x)
    return x * x
  }

  for i = 1, i <= 5, i++ {
    print(i + " squared is " + square(i))
  }
end
`,
  },
  {
    id: "fizzbuzz",
    name: "FizzBuzz",
    code: `start
  // Multiples of 3 become Fizz, multiples of 5 become Buzz.
  for i = 1, i <= 20, i++ {
    let word = ""
    if i % 3 == 0 {
      word += "Fizz"
    }
    if i % 5 == 0 {
      word += "Buzz"
    }

    // Still empty, so it was a multiple of neither.
    if word == "" {
      word += i
    }
    print(word)
  }
end
`,
  },
  {
    id: "primes",
    name: "Prime sieve",
    code: `start
  // Sieve of Eratosthenes: cross out the multiples of each prime.
  let limit = 40

  // One slot for each number from 0 to 39. 1 means crossed out.
  let crossed = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
  let found = ""
  let count = 0

  for n = 2, n < limit, n++ {
    if crossed[n] {
      continue
    }
    found += " " + n
    count++
    // Smaller multiples were already crossed out by smaller primes.
    for multiple = n * n, multiple < limit, multiple += n {
      crossed[multiple] = 1
    }
  }

  print("Primes below " + limit + ":" + found)
  print("Count: " + count)
end
`,
  },
  {
    id: "bubble-sort",
    name: "Bubble sort",
    code: `start
  // Swap neighbours that are in the wrong order. After each pass the largest
  // number left has reached its place, so the next pass can stop earlier.
  let values = [42, 7, 19, 3, 88, 25, 61, 10]
  let size = 8

  // Arrays cannot be passed to functions, but functions can read global ones.
  fun show {
    arg = (label)
    let line = label
    for i = 0, i < size, i++ {
      line += " " + values[i]
    }
    print(line)
  }

  show("Start: ")

  for last = size - 1, last > 0, last-- {
    let swapped = false
    for i = 0, i < last, i++ {
      if values[i] > values[i + 1] {
        let held = values[i]
        values[i] = values[i + 1]
        values[i + 1] = held
        swapped = true
      }
    }
    if !swapped {
      break
    }
    show("Pass " + (size - last) + ":")
  }

  show("Sorted:")
end
`,
  },
  {
    id: "hanoi",
    name: "Towers of Hanoi",
    code: `start
  // Move a tower from A to C, one disk at a time, never a larger disk on a smaller one.
  let moves = 0

  fun hanoi {
    arg = (disks, from, to, spare)
    if disks == 0 {
      return 0
    }
    // Clear the way, move the largest disk, then put the rest back on top.
    hanoi(disks - 1, from, spare, to)
    moves++
    print(moves + ". disk " + disks + ": " + from + " -> " + to)
    hanoi(disks - 1, spare, to, from)
    return 0
  }

  hanoi(4, "A", "C", "B")
  print("Done in " + moves + " moves.")
end
`,
  },
  {
    id: "gcd",
    name: "GCD (reads input)",
    code: `start
  // Euclid's algorithm: replace the pair (a, b) with (b, a % b) until b is 0.
  fun gcd {
    arg = (a, b)
    while b != 0 {
      let rest = a % b
      print(a + " % " + b + " = " + rest)
      a = b
      b = rest
    }
    return a
  }

  let a
  let b
  input(a)
  input(b)

  let divisor = gcd(a, b)
  print("Greatest common divisor: " + divisor)
  print("Least common multiple: " + a * b / divisor)
end
`,
    input: "1071 462",
  },
  {
    id: "mandelbrot",
    name: "Mandelbrot",
    code: `start
  // Each character is a point (cx, cy). Repeat z = z * z + c and count the
  // steps until z runs away. Points that never do are inside the set.
  let columns = 44
  let rows = 17
  let limit = 60

  // A character for each speed, from quick escapes to slow ones.
  let shades = [" ", ".", ":", "-", "=", "+", "*", "%"]

  for row = 0, row < rows, row++ {
    let cy = (row - (rows - 1) / 2) * 0.15
    let line = ""

    for column = 0, column < columns, column++ {
      let cx = column * 0.066 - 2.1
      let x = 0
      let y = 0
      let steps = 0
      while x * x + y * y <= 4 && steps < limit {
        let next = x * x - y * y + cx
        y = 2 * x * y + cy
        x = next
        steps++
      }

      if steps == limit {
        line += "@"
      } else if steps > 15 {
        line += shades[7]
      } else {
        line += shades[(steps - steps % 2) / 2]
      }
    }
    print(line)
  }
end
`,
  },
  {
    id: "typo",
    name: "A typo (see the error)",
    code: `start
  let total = 0
  for i = 1, i <= 10, i++ {
    total += i
  }
  print("Sum: " + totl)
end
`,
  },
];
