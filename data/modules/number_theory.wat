(module
  ;; Fibonacci and number theory module
  
  ;; Calculate Fibonacci number iteratively
  (func $fibonacci (param $n i32) (result i32)
    (local $a i32)
    (local $b i32)
    (local $temp i32)
    (local $i i32)
    
    ;; Handle base cases
    local.get $n
    i32.const 0
    i32.le_s
    (if
      (then
        i32.const 0
        return
      )
    )
    
    local.get $n
    i32.const 1
    i32.eq
    (if
      (then
        i32.const 1
        return
      )
    )
    
    ;; Initialize
    i32.const 0
    local.set $a
    i32.const 1
    local.set $b
    i32.const 2
    local.set $i
    
    ;; Iterate
    (block $break
      (loop $continue
        local.get $i
        local.get $n
        i32.gt_s
        br_if $break
        
        local.get $a
        local.get $b
        i32.add
        local.set $temp
        
        local.get $b
        local.set $a
        
        local.get $temp
        local.set $b
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $b
  )
  
  ;; Check if number is prime
  (func $is_prime (param $n i32) (result i32)
    (local $i i32)
    
    ;; Handle edge cases
    local.get $n
    i32.const 2
    i32.lt_s
    (if
      (then
        i32.const 0
        return
      )
    )
    
    local.get $n
    i32.const 2
    i32.eq
    (if
      (then
        i32.const 1
        return
      )
    )
    
    ;; Check if even
    local.get $n
    i32.const 1
    i32.and
    i32.eqz
    (if
      (then
        i32.const 0
        return
      )
    )
    
    ;; Check odd divisors up to sqrt(n)
    i32.const 3
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $i
        i32.mul
        local.get $n
        i32.gt_s
        br_if $break
        
        local.get $n
        local.get $i
        i32.rem_s
        i32.eqz
        (if
          (then
            i32.const 0
            return
          )
        )
        
        local.get $i
        i32.const 2
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    i32.const 1
  )
  
  ;; Calculate greatest common divisor
  (func $gcd (param $a i32) (param $b i32) (result i32)
    (local $temp i32)
    
    (block $break
      (loop $continue
        local.get $b
        i32.eqz
        br_if $break
        
        local.get $a
        local.get $b
        i32.rem_s
        local.set $temp
        
        local.get $b
        local.set $a
        
        local.get $temp
        local.set $b
        
        br $continue
      )
    )
    
    local.get $a
  )
  
  ;; Calculate least common multiple
  (func $lcm (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.mul
    local.get $a
    local.get $b
    call $gcd
    i32.div_s
  )
  
  ;; Calculate factorial
  (func $factorial (param $n i32) (result i32)
    (local $result i32)
    (local $i i32)
    
    i32.const 1
    local.set $result
    i32.const 1
    local.set $i
    
    (block $break
      (loop $continue
        local.get $i
        local.get $n
        i32.gt_s
        br_if $break
        
        local.get $result
        local.get $i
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
  
  ;; Count digits in a number
  (func $count_digits (param $n i32) (result i32)
    (local $count i32)
    
    i32.const 0
    local.set $count
    
    local.get $n
    i32.const 0
    i32.eq
    (if
      (then
        i32.const 1
        return
      )
    )
    
    (block $break
      (loop $continue
        local.get $n
        i32.eqz
        br_if $break
        
        local.get $n
        i32.const 10
        i32.div_s
        local.set $n
        
        local.get $count
        i32.const 1
        i32.add
        local.set $count
        
        br $continue
      )
    )
    
    local.get $count
  )
  
  (export "fibonacci" (func $fibonacci))
  (export "is_prime" (func $is_prime))
  (export "gcd" (func $gcd))
  (export "lcm" (func $lcm))
  (export "factorial" (func $factorial))
  (export "count_digits" (func $count_digits))
)
