(module
  ;; 示例模块：简单的数学运算
  
  (func $add (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.add
  )
  
  (func $multiply (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.mul
  )
  
  (func $main (result i32)
    ;; 计算 (5 + 3) * 2 = 16
    i32.const 5
    i32.const 3
    call $add
    i32.const 2
    call $multiply
  )
  
  (export "add" (func $add))
  (export "multiply" (func $multiply))
  (export "main" (func $main))
)
