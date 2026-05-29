import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'

import { useTheme } from '@/hooks/use-theme'
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'

const options = [
    { value: 'light' as const, icon: SunIcon, label: 'Claro' },
    { value: 'dark' as const, icon: MoonIcon, label: 'Escuro' },
    { value: 'system' as const, icon: MonitorIcon, label: 'Sistema' },
]

export function ThemeToggle() {
    const { theme, setTheme } = useTheme()

    return (
        <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Tema</DropdownMenuLabel>
            <DropdownMenuGroup>
                {options.map(({ value, icon: Icon, label }) => (
                    <DropdownMenuItem key={value} onClick={() => setTheme(value)}>
                        <Icon />
                        <span className="flex-1">{label}</span>
                        {theme === value && <CheckIcon className="ml-auto" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuGroup>
        </>
    )
}
