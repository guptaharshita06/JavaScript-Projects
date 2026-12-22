(function () {

  let tests = [];

  // Register a test

  function test(name, callback) {

    if (typeof name !== "string") {
      throw new Error("Test name must be a string.");
    }

    if (typeof callback !== "function") {
      throw new Error("Test callback must be a function.");
    }

    tests.push({
      name,
      callback
    });

  }

  // Convert values into readable text

  function format(value) {

    if (typeof value === "string") {
      return JSON.stringify(value);
    }

    if (value === undefined) {
      return "undefined";
    }

    try {
      return JSON.stringify(value, null, 2) ??
        String(value);
    } catch {
      return String(value);
    }

  }

  // Compare plain objects and arrays

  function deepEqual(a, b) {

    if (Object.is(a, b)) {
      return true;
    }

    if (
      a === null ||
      b === null ||
      typeof a !== "object" ||
      typeof b !== "object"
    ) {
      return false;
    }

    if (Array.isArray(a) !== Array.isArray(b)) {
      return false;
    }

    if (Array.isArray(a) && a.length !== b.length) {
      return false;
    }

    const keysA = Object.keys(a);
    const keysB = Object.keys(b);

    if (keysA.length !== keysB.length) {
      return false;
    }

    return keysA.every(key =>

      Object.prototype.hasOwnProperty.call(b, key) &&

      deepEqual(a[key], b[key])

    );

  }

  // Assertion helper

  function assert(condition, expected, actual) {

    if (!condition) {

      throw new Error(

        `Expected: ${format(expected)}\n` +

        `Received: ${format(actual)}`

      );

    }

  }

  // Main expect function

  function expect(actual) {

    return {

      // Strict value comparison

      toBe(expected) {

        assert(
          Object.is(actual, expected),
          expected,
          actual
        );

      },

      // Object and array comparison

      toEqual(expected) {

        assert(
          deepEqual(actual, expected),
          expected,
          actual
        );

      },

      // Truthy check

      toBeTruthy() {

        assert(
          Boolean(actual),
          "Truthy value",
          actual
        );

      },

      // Falsy check

      toBeFalsy() {

        assert(
          !actual,
          "Falsy value",
          actual
        );

      },

      // Array or string contains

      toContain(expected) {

        const validType =

          Array.isArray(actual) ||

          (
            typeof actual === "string" &&
            typeof expected === "string"
          );

        assert(
          validType && actual.includes(expected),
          `Value containing ${format(expected)}`,
          actual
        );

      },

      // Greater than

      toBeGreaterThan(expected) {

        assert(

          typeof actual === "number" &&
          typeof expected === "number" &&
          actual > expected,

          `Number greater than ${expected}`,

          actual

        );

      },

      // Less than

      toBeLessThan(expected) {

        assert(

          typeof actual === "number" &&
          typeof expected === "number" &&
          actual < expected,

          `Number less than ${expected}`,

          actual

        );

      }

    };

  }

  // Run all registered tests

  async function runTests() {

    const results = [];

    for (const currentTest of tests) {

      const start = performance.now();

      try {

        await currentTest.callback();

        results.push({

          name: currentTest.name,

          status: "passed",

          duration: performance.now() - start,

          error: ""

        });

      } catch (error) {

        results.push({

          name: currentTest.name,

          status: "failed",

          duration: performance.now() - start,

          error: error instanceof Error
            ? error.message
            : String(error)

        });

      }

    }

    return results;

  }

  // Remove old registered tests

  function resetTests() {

    tests = [];

  }

  // Get registered tests

  function getTests() {

    return [...tests];

  }

  // Export library to browser

  window.TestCraft = {

    test,

    expect,

    runTests,

    resetTests,

    getTests

  };

})();