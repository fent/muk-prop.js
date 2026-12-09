// A namespace is used so that a function can be used as the default export with
// the functions `restore` and `isMocked` attached. This keeps the old interface
// around and minimizes breaking changes.
namespace mukProp {
  export type Target = Record<string, any>;

  export interface mukPropFunc {
    (obj: Target, key: string, value?: any): void;
    property(obj: Target, key: string, descriptor: PropertyDescriptor): void;
    restore(): void;
    isMocked(obj: Target, key: string): boolean;
    mukProp: mukProp.mukPropFunc;
    default: mukProp.mukPropFunc;
  }
}

interface Mock {
  descriptor?: PropertyDescriptor;
  hasOwnProperty: boolean;
}

// Keep track of mocks so that the user can know if an object property
// has been previously mocked, and to restore mocks.
const allMocks = new Map<mukProp.Target, Map<string, Mock>>();

const defineMock = (
  obj: mukProp.Target,
  key: string,
  descriptor: PropertyDescriptor,
) => {
  const hasOwnProperty = Object.hasOwn(obj, key);

  // Add to list of mocks.
  let objMocks = allMocks.get(obj);
  if (!objMocks) {
    objMocks = new Map();
    allMocks.set(obj, objMocks);
  }
  if (!objMocks.has(key)) {
    objMocks.set(key, {
      descriptor: Object.getOwnPropertyDescriptor(obj, key),
      // Make sure the key exists on object not the prototype
      hasOwnProperty,
    });
  }

  // Delete the origin key, redefine it below
  if (hasOwnProperty) {
    delete obj[key];
  }

  Object.defineProperty(obj, key, {
    configurable: true,
    enumerable: true,
    ...descriptor,
  });
};

/**
 * Mocks a value of an object.
 */
let mukProp = ((obj: mukProp.Target, key: string, value?: any) => {
  defineMock(obj, key, { value, writable: true });
}) as mukProp.mukPropFunc;

/**
 * Mocks a property descriptor (e.g. getter/setter) of an object.
 */
mukProp.property = (
  obj: mukProp.Target,
  key: string,
  descriptor: PropertyDescriptor,
) => {
  defineMock(obj, key, descriptor);
};

/**
 * Restore all mocks
 */
mukProp.restore = () => {
  for (let [obj, objMocks] of allMocks.entries()) {
    for (let [key, mock] of objMocks.entries()) {
      if (!mock.hasOwnProperty) {
        // Delete the mock key, use key on the prototype
        delete obj[key];
      } else {
        // Redefine the origin key instead of the mock key
        Object.defineProperty(obj, key, mock.descriptor as PropertyDescriptor);
      }
    }
  }
  allMocks.clear();
};

mukProp.isMocked = (obj: mukProp.Target, key: string) => {
  let objMocks = allMocks.get(obj);
  return objMocks ? objMocks.has(key) : false;
};

mukProp.mukProp = mukProp;
mukProp.default = mukProp;

// Statically recognizable exports for Node.js cjs-module-lexer (ESM named import support)
module.exports = mukProp;
module.exports.default = mukProp;
module.exports.mukProp = mukProp;
module.exports.property = mukProp.property;
module.exports.restore = mukProp.restore;
module.exports.isMocked = mukProp.isMocked;

export = mukProp;
