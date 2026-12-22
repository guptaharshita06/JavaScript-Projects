// MiniUI Framework

let rootElement = null;
let rootComponent = null;

let currentInstance = null;
let hookIndex = 0;

let scheduled = false;

const instances = new Map();

// Create a virtual element
export function h(type, props = {}, ...children) {
  return {
    type,
    props: props || {},
    children: children.flat(Infinity)
  };
}

// Schedule UI updates
function scheduleRender() {
  if (scheduled) return;

  scheduled = true;

  queueMicrotask(() => {
    scheduled = false;
    refresh();
  });
}

// State hook
export function useState(initialValue) {
  if (!currentInstance) {
    throw new Error(
      "useState must be called inside a component."
    );
  }

  const instance = currentInstance;
  const index = hookIndex++;

  if (!(index in instance.hooks)) {
    instance.hooks[index] =
      typeof initialValue === "function"
        ? initialValue()
        : initialValue;
  }

  function setState(nextValue) {
    const previous = instance.hooks[index];

    const updated =
      typeof nextValue === "function"
        ? nextValue(previous)
        : nextValue;

    if (Object.is(previous, updated)) {
      return;
    }

    instance.hooks[index] = updated;

    scheduleRender();
  }

  return [
    instance.hooks[index],
    setState
  ];
}

// Convert virtual elements into real DOM
function createDOM(vnode, path, usedInstances) {

  // Ignore empty values
  if (
    vnode === null ||
    vnode === undefined ||
    typeof vnode === "boolean"
  ) {
    return document.createTextNode("");
  }

  // Text nodes
  if (
    typeof vnode === "string" ||
    typeof vnode === "number"
  ) {
    return document.createTextNode(String(vnode));
  }

  // Functional components
  if (typeof vnode.type === "function") {

    let instance = instances.get(path);

    if (!instance || instance.type !== vnode.type) {
      instance = {
        type: vnode.type,
        hooks: []
      };

      instances.set(path, instance);
    }

    usedInstances.add(path);

    const previousInstance = currentInstance;
    const previousHookIndex = hookIndex;

    currentInstance = instance;
    hookIndex = 0;

    let result;

    try {
      result = vnode.type({
        ...vnode.props,
        children: vnode.children
      });
    } finally {
      currentInstance = previousInstance;
      hookIndex = previousHookIndex;
    }

    return createDOM(
      result,
      path + "/component",
      usedInstances
    );
  }

  // Create HTML element
  const element = document.createElement(vnode.type);

  // Set properties and events
  Object.entries(vnode.props).forEach(([key, value]) => {

    if (key === "className") {
      element.className = value;

    } else if (
      key.startsWith("on") &&
      typeof value === "function"
    ) {
      const eventName = key.slice(2).toLowerCase();

      element.addEventListener(eventName, value);

    } else if (
      key === "value" ||
      key === "checked" ||
      key === "disabled"
    ) {
      element[key] = value;

    } else if (
      value !== null &&
      value !== undefined &&
      value !== false
    ) {
      element.setAttribute(
        key,
        value === true ? "" : String(value)
      );
    }
  });

  // Render children
  vnode.children.forEach((child, index) => {
    element.appendChild(
      createDOM(
        child,
        path + "/" + index,
        usedInstances
      )
    );
  });

  return element;
}

// Render application
export function render(component, container) {
  rootComponent = component;
  rootElement = container;

  instances.clear();

  refresh();
}

// Re-render application
export function refresh() {
  if (!rootElement || !rootComponent) return;

  const usedInstances = new Set();

  const tree = h(rootComponent);

  const dom = createDOM(
    tree,
    "root",
    usedInstances
  );

  rootElement.replaceChildren(dom);

  // Remove state of unmounted components
  for (const path of instances.keys()) {
    if (!usedInstances.has(path)) {
      instances.delete(path);
    }
  }
}