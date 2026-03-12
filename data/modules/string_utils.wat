(module
  ;; String utilities module
  ;; Provides basic string operations
  
  (memory (export "memory") 1)
  
  ;; Get string length (null-terminated)
  (func $strlen (param $ptr i32) (result i32)
    (local $len i32)
    
    i32.const 0
    local.set $len
    
    (block $break
      (loop $continue
        local.get $ptr
        local.get $len
        i32.add
        i32.load8_u
        
        i32.eqz
        br_if $break
        
        local.get $len
        i32.const 1
        i32.add
        local.set $len
        
        br $continue
      )
    )
    
    local.get $len
  )
  
  ;; Compare two strings
  (func $strcmp (param $ptr1 i32) (param $ptr2 i32) (result i32)
    (local $i i32)
    (local $c1 i32)
    (local $c2 i32)
    
    i32.const 0
    local.set $i
    
    (block $break
      (loop $continue
        ;; Load characters
        local.get $ptr1
        local.get $i
        i32.add
        i32.load8_u
        local.set $c1
        
        local.get $ptr2
        local.get $i
        i32.add
        i32.load8_u
        local.set $c2
        
        ;; Check if different
        local.get $c1
        local.get $c2
        i32.ne
        br_if $break
        
        ;; Check if both are null terminators
        local.get $c1
        i32.eqz
        br_if $break
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
    
    local.get $c1
    local.get $c2
    i32.sub
  )
  
  ;; Copy string
  (func $strcpy (param $dest i32) (param $src i32)
    (local $i i32)
    (local $c i32)
    
    i32.const 0
    local.set $i
    
    (block $break
      (loop $continue
        local.get $src
        local.get $i
        i32.add
        i32.load8_u
        local.set $c
        
        local.get $dest
        local.get $i
        i32.add
        local.get $c
        i32.store8
        
        local.get $c
        i32.eqz
        br_if $break
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
  )
  
  ;; Convert to uppercase
  (func $toupper (param $ptr i32)
    (local $i i32)
    (local $c i32)
    
    i32.const 0
    local.set $i
    
    (block $break
      (loop $continue
        local.get $ptr
        local.get $i
        i32.add
        i32.load8_u
        local.set $c
        
        ;; Check if null terminator
        local.get $c
        i32.eqz
        br_if $break
        
        ;; Check if lowercase (97-122)
        local.get $c
        i32.const 97
        i32.ge_s
        (if
          (then
            local.get $c
            i32.const 122
            i32.le_s
            (if
              (then
                ;; Convert to uppercase
                local.get $ptr
                local.get $i
                i32.add
                local.get $c
                i32.const 32
                i32.sub
                i32.store8
              )
            )
          )
        )
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
  )
  
  ;; Convert to lowercase
  (func $tolower (param $ptr i32)
    (local $i i32)
    (local $c i32)
    
    i32.const 0
    local.set $i
    
    (block $break
      (loop $continue
        local.get $ptr
        local.get $i
        i32.add
        i32.load8_u
        local.set $c
        
        local.get $c
        i32.eqz
        br_if $break
        
        ;; Check if uppercase (65-90)
        local.get $c
        i32.const 65
        i32.ge_s
        (if
          (then
            local.get $c
            i32.const 90
            i32.le_s
            (if
              (then
                local.get $ptr
                local.get $i
                i32.add
                local.get $c
                i32.const 32
                i32.add
                i32.store8
              )
            )
          )
        )
        
        local.get $i
        i32.const 1
        i32.add
        local.set $i
        
        br $continue
      )
    )
  )
  
  (export "strlen" (func $strlen))
  (export "strcmp" (func $strcmp))
  (export "strcpy" (func $strcpy))
  (export "toupper" (func $toupper))
  (export "tolower" (func $tolower))
)
