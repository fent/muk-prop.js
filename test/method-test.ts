import muk from '../src';
import assert from 'node:assert/strict';
import fs from 'fs';

describe('Mock methods', () => {
  const readFile = fs.readFile;
  const mkdir = fs.mkdir;

  afterEach(muk.restore);

  it('Contains original methods', () => {
    assert.equal(typeof fs.readFile, 'function', 'fs.readFile is function');
    assert.equal(
      typeof fs.readFileSync,
      'function',
      'fs.readFileSync is function',
    );
  });

  it('Methods are new objects after mocked', () => {
    const readFileMock = (
      path: string,
      callback: (err: Error | null, contents: string) => void,
    ) => {
      process.nextTick(callback.bind(null, null, 'hello!'));
    };

    const mkdirMock = (path: string, callback: (err: Error | null) => void) => {
      process.nextTick(callback.bind(null, null));
    };

    muk(fs, 'readFile', readFileMock);
    muk(fs, 'mkdir', mkdirMock);
    assert.equal(fs.readFile, readFileMock, 'object method is equal to mock');
    assert.equal(fs.mkdir, mkdirMock, 'object method is equal to mock');
  });

  it('No errors calling new mocked methods', (done) => {
    const readFileMock = (
      path: string,
      callback: (err: Error | null, contents: string) => void,
    ) => {
      process.nextTick(callback.bind(null, null, 'hello!'));
    };
    muk(fs, 'readFile', readFileMock);

    fs.readFile('grimer', (err: Error | null, data: Buffer) => {
      assert.ifError(err);
      assert.equal(data, 'hello!', 'data matches');
      done();
    });
  });

  it('Should have original methods after muk.restore()', () => {
    muk.restore();
    assert.equal(fs.readFile, readFile, 'original method is restored');
    assert.equal(fs.mkdir, mkdir, 'original method is restored');

    const readFileMock = (
      path: string,
      callback: (err: Error | null, contents: string) => void,
    ) => {
      process.nextTick(callback.bind(null, null, 'hello!'));
    };
    muk(fs, 'readFile', readFileMock);
    muk(fs, 'readFile', readFileMock);
    muk.restore();
    assert.equal(
      fs.readFile,
      readFile,
      'mock twices, original method should be restored too',
    );
  });

  it('Should mock method on prototype', () => {
    const newFs = Object.create(fs);
    const readFileMock = (
      path: string,
      callback: (err: Error | null, contents: string) => void,
    ) => {
      process.nextTick(callback.bind(null, null, 'hello!'));
    };
    muk(newFs, 'readFile', readFileMock);
    assert.equal(
      newFs.readFile,
      readFileMock,
      'object method is equal to mock',
    );

    muk.restore();
    assert.equal(newFs.readFile, readFile, 'object method is equal to origin');
  });
});

describe('Mock property', () => {
  const config = {
    enableCache: true,
    delay: 10,
  };

  const home = process.env.HOME;

  afterEach(muk.restore);

  it('Should mock plain object successfully', () => {
    const plainObj = Object.create(null);
    plainObj.testKey = 'testValue';
    muk(plainObj, 'testKey', 'mockValue');
    assert.equal(plainObj.testKey, 'mockValue', 'testKey is mockValue');
  });

  it('Contains original property', () => {
    assert.equal(config.enableCache, true, 'enableCache is true');
    assert.equal(config.delay, 10, 'delay is 10');
  });

  it('Property are new after mocked', () => {
    muk(config, 'enableCache', false);
    muk(config, 'delay', 0);
    muk(process.env, 'HOME', '/mockhome');

    assert.equal(config.enableCache, false, 'enableCache is false');
    assert.equal(config.delay, 0, 'delay is 0');
    assert.equal(
      process.env.HOME,
      '/mockhome',
      'process.env.HOME is /mockhome',
    );
  });

  it('Should have original properties after muk.restore()', () => {
    muk(config, 'enableCache', false);
    muk(config, 'enableCache', false);
    muk(config, 'delay', 0);
    muk(process.env, 'HOME', '/mockhome');
    muk(config, 'notExistProp', 'value');
    muk(process.env, 'notExistProp', 0);
    muk.restore();

    assert.equal(config.enableCache, true, 'enableCache is true');
    assert.equal(config.delay, 10, 'delay is 10');
    assert.equal(process.env.HOME, home, `process.env.HOME is ${home}`);
    assert(
      !Object.prototype.hasOwnProperty.call(config, 'notExistProp'),
      'notExistProp is deleted',
    );
    assert(
      !Object.prototype.hasOwnProperty.call(process.env, 'notExistProp'),
      'notExistProp is deleted',
    );
  });

  it('Should be undefined when value is not set', () => {
    muk(config, 'enableCache');
    assert.equal(config.enableCache, undefined, 'enableCache is undefined');
  });

  it('Should mock property on prototype', () => {
    const newConfig = Object.create(config);
    muk(newConfig, 'enableCache', false);
    assert.deepEqual(
      Object.keys(newConfig),
      ['enableCache'],
      'obj should contain properties',
    );
    assert.equal(newConfig.enableCache, false, 'enableCache is false');

    muk.restore();
    assert.equal(newConfig.enableCache, true, 'enableCache is false');
  });

  it('Should mock Map value', () => {
    const localConfig: any = {};
    muk(localConfig, 'testKey', new Map());
    localConfig.testKey.set('mapKey', 'mapValue');
    assert.equal(
      localConfig.testKey.get('mapKey'),
      'mapValue',
      'testKey is mockValue',
    );
  });

  it('Should mock Set value', () => {
    const localConfig: any = {};
    muk(localConfig, 'testKey', new Set());
    localConfig.testKey.add('setValue');
    assert(localConfig.testKey.has('setValue'));
    assert.equal(localConfig.testKey.size, 1, 'testKey is mockValue');
  });

  it('Should mock object with get/set properties as plain value', () => {
    const obj: any = { a: 1 };
    muk(obj, 'a', { get: () => 2 });
    assert.equal(typeof obj.a.get, 'function');
    assert.equal(obj.a.get(), 2);
  });
});

describe('Mock getter', () => {
  const obj = {
    get a() {
      return 1;
    },
  };

  afterEach(muk.restore);

  it('Contains original getter', () => {
    assert.equal(obj.a, 1, 'property a of obj is 1');
  });

  it('Methods are new getter after mocked', () => {
    muk(obj, 'a', 2);
    assert.equal(obj.a, 2, 'property a of obj is equal to mock');
  });

  it('Should have original getter after muk.restore()', () => {
    muk(obj, 'a', 2);
    muk.restore();
    assert.equal(obj.a, 1, 'property a of obj is equal to origin');
  });

  it('Should mock property on prototype', () => {
    const newObj = Object.create(obj);
    muk(newObj, 'a', 2);
    assert.deepEqual(
      Object.keys(newObj),
      ['a'],
      'obj should contain properties',
    );
    assert.equal(newObj.a, 2, 'property a of obj is equal to mock');

    muk.restore();
    assert.equal(newObj.a, 1, 'property a of obj is equal to origin');
  });
});

describe('Mock value with getter', () => {
  const obj = {
    a: 1,
  };

  afterEach(muk.restore);

  it('Value are new getter after mocked', () => {
    muk.property(obj, 'a', {
      get: () => 2,
    });
    assert.equal(obj.a, 2, 'property a of obj is 2 with getter');
  });

  it('Should throw error when getter', () => {
    muk.property(obj, 'a', {
      get: () => {
        throw Error('oh no');
      },
    });

    try {
      // eslint-disable-next-line
      obj.a;
    } catch (e: any) {
      assert.equal(e.message, 'oh no');
    }
  });

  it('Should have original getter after muk.restore()', () => {
    muk.property(obj, 'a', {
      get: () => 2,
    });

    muk.restore();
    assert.equal(obj.a, 1, 'property a of obj is equal to original');
  });
});

describe('Mock value with setter', () => {
  const obj = {
    _a: 1,
    a: -1,
  };

  Object.defineProperty(obj, 'a', {
    configurable: true,
    set: (value: number) => (obj._a = value),
    get: () => obj._a,
  });

  afterEach(muk.restore);

  it('Value are new setter after mocked', () => {
    muk.property(obj, 'a', {
      set: (value: number) => (obj._a = value + 1),
      get: () => obj._a,
    });
    obj.a = 2;
    assert.equal(obj.a, 3, 'property a of obj is 3 with getter');
  });

  it('Should throw error when setter', () => {
    muk.property(obj, 'a', {
      set: () => {
        throw Error('oh no');
      },
    });

    try {
      obj.a = 2;
    } catch (e: any) {
      assert.equal(e.message, 'oh no');
    }
  });

  it('Should have original setter after muk.restore()', () => {
    muk.property(obj, 'a', {
      set: (value: number) => (obj._a = value + 1),
    });

    muk.restore();
    obj.a = 2;
    assert.equal(obj.a, 2, 'property a of obj is equal to original');
  });
});

describe('Mock check', () => {
  afterEach(muk.restore);

  it('Should check whether is mocked', () => {
    const obj = {
      a: 1,
    };
    assert.equal(muk.isMocked(obj, 'a'), false, 'obj should not be mocked');

    muk(obj, 'a', 2);
    assert.ok(muk.isMocked(obj, 'a'), 'obj should be mocked');
  });

  it('Should not be enumerable', () => {
    const obj = {
      a: 1,
    };
    muk(obj, 'a', 2);
    assert.deepEqual(Object.keys(obj), ['a']);

    const keys = [];
    for (let key in obj) {
      keys.push(key);
    }
    assert.deepEqual(keys, ['a']);
  });

  it('Should be restored', () => {
    const obj = {
      a: 1,
    };
    muk(obj, 'a', 2);
    assert.equal(muk.isMocked(obj, 'a'), true);
    muk.restore();
    assert.equal(obj.a, 1);
    assert.equal(muk.isMocked(obj, 'a'), false);
  });

  it('Should check different type', () => {
    const obj = {
      a: 1,
      b: '1',
      c: true,
      d: {},
      get e() {
        return 1;
      },
    };
    muk(obj, 'a', 2);
    assert.ok(muk.isMocked(obj, 'a'));

    muk(obj, 'b', '2');
    assert.ok(muk.isMocked(obj, 'b'));

    muk(obj, 'c', false);
    assert.ok(muk.isMocked(obj, 'c'));

    muk(obj, 'd', { d: 1 });
    assert.ok(muk.isMocked(obj, 'd'));

    muk(obj, 'e', 2);
    assert.ok(muk.isMocked(obj, 'e'));
  });

  it('Should check process.env', () => {
    muk(process.env, 'HOME', '/mockhome');
    assert.equal(process.env.HOME, '/mockhome');
    assert.ok(muk.isMocked(process.env, 'HOME'));
  });
});
