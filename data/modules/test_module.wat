(module
  ;; 测试模块：故意包含一个会导致错误的函数
  ;; 用于演示自我修复功能
  
  (func $buggy_function (result i32)
    ;; 模拟一个错误：除以零
    ;; 这会导致运行时 panic
    i32.const 10
    i32.const 0
    i32.div_s
  )
  
  ;; 导出函数供外部调用
  (export "main" (func $buggy_function))
  (export "buggy_function" (func $buggy_function))
)
