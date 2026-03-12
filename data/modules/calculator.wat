(module
  ;; Simple calculator module
  ;; Exports: add, subtract, multiply, divide
  
  (func $add (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.add
  )
  
  (func $subtract (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.sub
  )
  
  (func $multiply (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.mul
  )
  
  (func $divide (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.div_s
  )
  
  (func $modulo (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.rem_s
  )
  
  (func $power (param $base i32) (param $exp i32) (result i32)
    (local $result i32)
    (local $i i32)
    
    local.get $base
    local.set $result
    
    i32.const 1
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $exp
        i32.ge_s
        br_if $break
        
        local.get $result
        local.get $base
        i32.mul
        local.set $result
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $result
  )
  
  (export "add" (func $add))
  (export "subtract" (func $subtract))
  (export "multiply" (func $multiply))
  (export "divide" (func $divide))
  (export "modulo" (func $modulo))
  (export "power" (func $power))
)
