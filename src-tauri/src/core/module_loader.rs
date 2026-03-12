use std::collections::HashMap;
use std::path::Path;

use anyhow::Context;
use wasmer::{imports, wat2wasm, Instance, Module, Store, Value};

pub struct ModuleInstance {
    // store instance to allow interaction later
    pub instance: Instance,
}

pub struct ModuleLoader {
    store: Store,
    loaded_modules: HashMap<String, ModuleInstance>,
}

impl ModuleLoader {
    /// 构造新的 loader
    pub fn new() -> Self {
        let store = Store::default();
        Self {
            store,
            loaded_modules: HashMap::new(),
        }
    }

    /// 加载模块并保存实例
    pub fn load_module(&mut self, name: &str, wasm_path: &Path) -> Result<(), anyhow::Error> {
        let bytes = std::fs::read(wasm_path)
            .context(format!("failed to read wasm file {}", wasm_path.display()))?;
        let module = Module::new(&self.store, bytes)?;
        let import_object = imports! {};
        let instance = Instance::new(&mut self.store, &module, &import_object)?;
        self.loaded_modules.insert(name.to_string(), ModuleInstance { instance });
        Ok(())
    }

    /// 执行模块中导出的函数
    pub fn call(&mut self, name: &str, fn_name: &str) -> Result<Vec<Value>, anyhow::Error> {
        let module = self.loaded_modules.get(name)
            .context(format!("module {} not loaded", name))?;
        let func = module.instance.exports.get_function(fn_name)?;
        let results = func.call(&mut self.store, &[])?;
        Ok(results.to_vec())
    }

    /// 热重载模块
    pub fn reload_module(&mut self, wasm_path: &Path) -> Result<(), anyhow::Error> {
        // 1. 备份旧状态
        // 2. 加载新 Wasm 文件
        // 3. 原子替换实例
        // 4. 恢复状态
        // 简单实现: 清除并重新 load
        let name = wasm_path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("module");
        self.load_module(name, wasm_path)
    }

    /// 从 WAT 代码编译并热重载模块
    pub fn reload_from_wat(&mut self, module_name: &str, wat_code: &str) -> Result<(), anyhow::Error> {
        // 编译 WAT 为 WASM 字节
        let wasm_bytes = wat2wasm(wat_code.as_bytes())
            .context("Failed to compile WAT to WASM")?;

        // 创建新的 Module 实例
        let module = Module::new(&self.store, wasm_bytes)
            .context("Failed to create module from compiled WAT")?;

        // 创建实例
        let import_object = imports! {};
        let instance = Instance::new(&mut self.store, &module, &import_object)
            .context("Failed to instantiate module")?;

        // 替换旧实例
        self.loaded_modules.insert(module_name.to_string(), ModuleInstance { instance });

        log::info!("[ModuleLoader] Module {} reloaded from WAT", module_name);
        Ok(())
    }

    /// 获取所有已加载的模块名称
    pub fn list_module_names(&self) -> Vec<String> {
        self.loaded_modules.keys().cloned().collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasmer::wat2wasm;

    #[test]
    fn test_loader_load_and_call() {
        let mut loader = ModuleLoader::new();
        // create a simple wasm module that exports a function returning 42
        let wat = r#"(module
            (func $answer (result i32)
                i32.const 42
            )
            (export "answer" (func $answer))
        )"#;
        let wasm_bytes = wat2wasm(wat.as_bytes()).unwrap();
        let path = std::env::temp_dir().join("testmodule.wasm");
        std::fs::write(&path, wasm_bytes).unwrap();

        loader.load_module("test", &path).expect("load failed");
        let results = loader.call("test", "answer").unwrap();
        assert_eq!(results.len(), 1);
        if let wasmer::Value::I32(val) = results[0] {
            assert_eq!(val, 42);
        } else {
            panic!("unexpected return type");
        }
    }
}
