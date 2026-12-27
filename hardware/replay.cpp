#include "inspection.hpp"
#include <cassert>
#include <iostream>
using namespace solarguard;
int main() {
    Monitor m;
    assert(m.step({1000,1000,1000,false})==Action::monitor);
    assert(m.step({900,1000,1000,false})==Action::wait);
    assert(m.step({900,1000,1000,false})==Action::inspect);
    assert(m.step({900,1000,900,false})==Action::check_references);
    assert(m.step({-1,1000,1000,false})==Action::defer);
    assert(m.step({900,1000,1000,false})==Action::wait);
    assert(m.step({900,1000,1000,true})==Action::defer);
    assert(m.step({940,1000,1000,false})==Action::monitor);
    assert(m.step({1000,1000,1040,false})==Action::monitor);
    m.reset();
    Sample s{};
    const char* names[]={"defer","check","monitor","wait","inspect"};
    while (std::cin>>s.target>>s.weather>>s.peer>>s.stale)
        std::cout<<names[static_cast<int>(m.step(s))]<<'\n';
    return std::cin.eof()?0:1;
}
