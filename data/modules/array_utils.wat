(module
  ;; Array utilities module
  ;; Provides common array operations
  
  (memory (export "memory") 1)
  
  ;; Sum of integer array
  (func $sum (param $ptr i32) (param $len i32) (result i32)
    (local $sum i32)
    (local $i i32)
    
    i32.const 0
    local.set $sum
    i32.const 0
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $len
        i32.ge_s
        br_if $break
        
        local.get $sum
        local.get $ptr
        local.get $i
        i32.const 4
        i32.mul
        i32.add
        i32.load
        i32.add
        local.set $sum
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $sum
  )
  
  ;; Find maximum value
  (func $max (param $ptr i32) (param $len i32) (result i32)
    (local $max i32)
    (local $i i32)
    (local $val i32)
    
    ;; Initialize with first element
    local.get $ptr
    i32.load
    local.set $max
    
    i32.const 1
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $len
        i32.ge_s
        br_if $break
        
        local.get $ptr
        local.get $i
        i32.const 4
        i32.mul
        i32.add
        i32.load
        local.set $val
        
        local.get $val
        local.get $max
        i32.gt_s
        (if
          (then
            local.get $val
            local.set $max
          )
        )
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $max
  )
  
  ;; Find minimum value
  (func $min (param $ptr i32) (param $len i32) (result i32)
    (local $min i32)
    (local $i i32)
    (local $val i32)
    
    local.get $ptr
    i32.load
    local.set $min
    
    i32.const 1
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $len
        i32.ge_s
        br_if $break
        
        local.get $ptr
        local.get $i
        i32.const 4
        i32.mul
        i32.add
        i32.load
        local.set $val
        
        local.get $val
        local.get $min
        i32.lt_s
        (if
          (then
            local.get $val
            local.set $min
          )
        )
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $min
  )
  
  ;; Calculate average
  (func $average (param $ptr i32) (param $len i32) (result i32)
    (local $sum i32)
    
    local.get $ptr
    local.get $len
    call $sum
    local.set $sum
    
    local.get $sum
    local.get $len
    i32.div_s
  )
  
  ;; Reverse array in place
  (func $reverse (param $ptr i32) (param $len i32)
    (local $i i32)
    (local $j i32)
    (local $temp i32)
    
    i32.const 0
    local.set $i
    
    local.get $len
    i32.const 1
    i32.sub
    local.set $j
    
    (block $break
      (loop $continue
        local.get $i
        local.get $j
        i32.ge_s
        br_if $break
        
        ;; Swap elements
        local.get $ptr
        local.get $i
        i32.const 4
        i32.mul
        i32.add
        i32.load
        local.set $temp
        
        local.get $ptr
        local.get $i
        i32.const 4
        i32.mul
        i32.add
        local.get $ptr
        local.get $j
        i32.const 4
        i32.mul
        i32.add
        i32.load
        i32.store
        
        local.get $ptr
        local.get $j
        i32.const 4
        i32.mul
        i32.add
        local.get $temp
        i32.store
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        local.get $j
        i32.const 1
        i32.sub
        local.set $j
        
        br $continue
      )
    )
  )
  
  ;; Find element index (-1 if not found)
  (func $find (param $ptr i32) (param $len i32) (param $target i32) (result i32)
    (local $i i32)
    
    i32.const 0
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $len
        i32.ge_s
        br_if $break
        
        local.get $ptr
        local.get $i
        i32.const 4
        i32.mul
        i32.add
        i32.load
        local.get $target
        i32.eq
        br_if $break
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $i
    local.get $len
    i32.ge_s
    (if
      (then
        i32.const -1
        return
      )
    )
    
    local.get $i
  )
  
  (export "sum" (func $sum))
  (export "max" (func $max))
  (export "min" (func $min))
  (export "average" (func $average))
  (export "reverse" (func $reverse))
  (export "find" (func $find))
)
